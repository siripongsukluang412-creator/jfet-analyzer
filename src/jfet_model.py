"""N-channel JFET DC transfer model (Shockley, saturation region).

Lab 05 -- ENG29 2121 -- individual project ``jfet-analyzer``.
Implements FR-01 only (transfer curve); the self-bias solver lives in
``self_bias.py`` (FR-02/FR-03, Step 6).

Unit contract (no silent conversions anywhere):

    IDSS : mA
    VP   : V   (negative for an N-channel JFET, VP < 0)
    VGS  : V   (model domain VP <= VGS <= 0)
    ID   : mA

The Shockley transfer equation implemented here is

    ID = IDSS * (1 - VGS / VP) ** 2

and it is valid only inside the saturation region with VP <= VGS <= 0.
Anything outside that domain raises ``ModelInputError`` instead of being
clamped: a refused number is safer than a plausible wrong one (design D1).

Run:
    python src/jfet_model.py --idss 8 --vp -4
    python src/jfet_model.py --idss 8 --vp -4 --show
"""

from __future__ import annotations

import argparse
import math
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent

DEFAULT_IDSS_MA = 8.0
DEFAULT_VP_V = -4.0
DEFAULT_N_POINTS = 201
MIN_N_POINTS = 11
MAX_N_POINTS = 2001
# Anchored to the repo, so the command works from any working directory.
DEFAULT_OUT = PROJECT_ROOT / "outputs" / "transfer_curve.png"


class ModelInputError(ValueError):
    """Raised when a parameter or VGS value is outside the valid model range."""


def validate_params(idss_ma: float, vp_v: float) -> None:
    """Check the two model parameters (FR-03 input validation).

    IDSS must be a finite positive current, VP must be a finite negative
    voltage.  Both are required for the Shockley parabola to be meaningful.
    """
    if not math.isfinite(idss_ma) or idss_ma <= 0.0:
        raise ModelInputError(
            f"IDSS must be a finite value > 0 mA, got {idss_ma!r} mA"
        )
    if not math.isfinite(vp_v) or vp_v >= 0.0:
        raise ModelInputError(
            f"VP must be a finite value < 0 V for an N-channel JFET, got {vp_v!r} V"
        )


def shockley_id(vgs_v: float, idss_ma: float, vp_v: float) -> float:
    """Return ID in mA for one gate voltage VGS in V.

    Domain: ``vp_v <= vgs_v <= 0``.  ``vgs_v == vp_v`` is the cutoff boundary
    and returns exactly 0.0 mA; ``vgs_v == 0`` returns exactly IDSS (AC-01/AC-02).
    """
    validate_params(idss_ma, vp_v)
    if not math.isfinite(vgs_v):
        raise ModelInputError(f"VGS must be a finite value, got {vgs_v!r} V")
    if vgs_v > 0.0 or vgs_v < vp_v:
        raise ModelInputError(
            f"VGS = {vgs_v!r} V is outside the model domain "
            f"[{vp_v!r}, 0] V (saturation region only)"
        )
    return idss_ma * (1.0 - vgs_v / vp_v) ** 2


def sweep_vgs(vp_v: float, n_points: int = DEFAULT_N_POINTS) -> list[float]:
    """Return ``n_points`` VGS values covering the closed domain [VP, 0].

    The first sample is exactly VP (cutoff) and the last is exactly 0 (IDSS),
    so both endpoints are always present in the curve (design D2).
    """
    if not math.isfinite(vp_v) or vp_v >= 0.0:
        raise ModelInputError(
            f"VP must be a finite value < 0 V for an N-channel JFET, got {vp_v!r} V"
        )
    if not MIN_N_POINTS <= n_points <= MAX_N_POINTS:
        raise ModelInputError(
            f"n_points must be between {MIN_N_POINTS} and {MAX_N_POINTS}, "
            f"got {n_points!r}"
        )
    step = (n_points - 1)
    # The last sample is forced to +0.0 so the stdout summary never shows "-0.000 V".
    return [vp_v * (1.0 - i / step) if i < step else 0.0 for i in range(n_points)]


def transfer_curve(
    idss_ma: float, vp_v: float, n_points: int = DEFAULT_N_POINTS
) -> tuple[list[float], list[float]]:
    """Return ``(vgs_v, id_ma)`` sample lists for the transfer characteristic."""
    validate_params(idss_ma, vp_v)
    vgs = sweep_vgs(vp_v, n_points)
    id_ma = [shockley_id(v, idss_ma, vp_v) for v in vgs]
    return vgs, id_ma


def plot_transfer_curve(
    idss_ma: float,
    vp_v: float,
    out_path: Path = DEFAULT_OUT,
    n_points: int = DEFAULT_N_POINTS,
    show: bool = False,
) -> Path:
    """Render the transfer characteristic to ``out_path`` and return the path."""
    vgs_v, id_ma = transfer_curve(idss_ma, vp_v, n_points)

    import matplotlib

    if not show:
        # Headless by default so the same command works over SSH / CI (NFR-01).
        matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    fig, ax = plt.subplots(figsize=(9.0, 5.4), dpi=150)

    ax.plot(vgs_v, id_ma, color="#1f77b4", linewidth=2.2, zorder=3,
            label="Shockley transfer curve")
    ax.fill_between(vgs_v, 0.0, id_ma, color="#1f77b4", alpha=0.08, zorder=1)

    # Endpoint markers: IDSS at VGS = 0 and cutoff at VGS = VP (AC-01/AC-02).
    ax.plot([0.0], [idss_ma], marker="o", markersize=8, color="#d62728",
            linestyle="none", zorder=4)
    ax.annotate(
        f"IDSS = {idss_ma:.3f} mA\n(VGS = 0 V)",
        xy=(0.0, idss_ma), xytext=(-14, 14), textcoords="offset points",
        ha="right", va="bottom", fontsize=9, color="#7f1d1d",
    )
    ax.plot([vp_v], [0.0], marker="o", markersize=8, color="#2ca02c",
            linestyle="none", zorder=4)
    ax.annotate(
        f"VP = {vp_v:.3f} V\n(cutoff, ID = 0 mA)",
        xy=(vp_v, 0.0), xytext=(14, 26), textcoords="offset points",
        ha="left", va="bottom", fontsize=9, color="#14532d",
    )

    ax.axhline(0.0, color="black", linewidth=0.8, zorder=2)
    ax.axvline(0.0, color="black", linewidth=0.8, zorder=2)

    ax.set_xlabel("VGS (V)")
    ax.set_ylabel("ID (mA)")
    ax.set_title("N-Channel JFET Transfer Characteristic (Shockley Model)")
    ax.set_xlim(vp_v * 1.12, abs(vp_v) * 0.10)
    ax.set_ylim(0.0, idss_ma * 1.18)
    ax.grid(True, linestyle=":", linewidth=0.6, alpha=0.7)
    ax.legend(loc="lower right", fontsize=9, framealpha=0.95)

    equation = (
        "ID = IDSS (1 - VGS/VP)^2\n"
        f"IDSS = {idss_ma:.3f} mA, VP = {vp_v:.3f} V\n"
        "valid for VP <= VGS <= 0 V (saturation)"
    )
    ax.text(
        0.03, 0.96, equation, transform=ax.transAxes, va="top", ha="left",
        fontsize=9, family="monospace",
        bbox={"boxstyle": "round,pad=0.45", "facecolor": "white",
              "edgecolor": "#c7c7c7", "alpha": 0.95},
    )

    fig.tight_layout()
    out_path = Path(out_path)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(out_path)
    if show:
        plt.show()
    plt.close(fig)
    return out_path


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="jfet_model",
        description="Plot the N-channel JFET Shockley transfer characteristic "
                    "(ID in mA vs VGS in V, domain VP <= VGS <= 0).",
        allow_abbrev=False,
    )
    parser.add_argument("--idss", type=float, default=DEFAULT_IDSS_MA,
                        help="saturation drain current IDSS in mA (> 0)")
    parser.add_argument("--vp", type=float, default=DEFAULT_VP_V,
                        help="pinch-off voltage VP in V (< 0 for N-channel)")
    parser.add_argument("--points", type=int, default=DEFAULT_N_POINTS,
                        help=f"number of curve samples ({MIN_N_POINTS}-{MAX_N_POINTS})")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT,
                        help="output PNG path")
    parser.add_argument("--show", action="store_true",
                        help="open an interactive window instead of Agg only")
    return parser


def main(argv: list[str] | None = None) -> int:
    args = _build_parser().parse_args(argv)

    try:
        validate_params(args.idss, args.vp)
        vgs_v, id_ma = transfer_curve(args.idss, args.vp, args.points)
        mid_vgs = args.vp / 2.0
        out_path = plot_transfer_curve(
            args.idss, args.vp, args.out, args.points, args.show
        )
    except ModelInputError as exc:
        print(f"INVALID_INPUT: {exc}", file=sys.stderr)
        return 2

    print("N-channel JFET transfer model (Shockley, saturation region)")
    print(f"  IDSS = {args.idss:.3f} mA    VP = {args.vp:.3f} V")
    print(f"  domain {args.vp:.3f} V <= VGS <= 0.000 V, samples = {len(vgs_v)}")
    print(f"  endpoint IDSS  : VGS = 0.000 V -> ID = {id_ma[-1]:.3f} mA")
    print(f"  check point    : VGS = {mid_vgs:.3f} V -> "
          f"ID = {shockley_id(mid_vgs, args.idss, args.vp):.3f} mA")
    print(f"  endpoint cutoff: VGS = {args.vp:.3f} V -> ID = {id_ma[0]:.3f} mA")
    try:
        shown = out_path.resolve().relative_to(PROJECT_ROOT)
    except ValueError:
        shown = out_path
    print(f"  plot saved     : {shown.as_posix()}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
