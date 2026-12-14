"""N-channel JFET DC self-bias solver (FR-02 / FR-03).

Lab 05 -- ENG29 2121 -- individual project ``jfet-analyzer``.

Circuit: gate grounded through RG (IG ~ 0), source resistor RS, drain
resistor RD, supply VDD.  DC relations used here:

    VGS = -ID * RS
    VDS = VDD - ID * (RD + RS)
    ID  = IDSS * (1 - VGS / VP)^2        (Shockley, saturation only)

Substituting the bias line into Shockley gives the quadratic

    IDSS*a^2*ID^2 - (2*IDSS*a + 1)*ID + IDSS = 0 ,   a = RS / |VP|

which always has two real roots because the discriminant is
``4*IDSS*a + 1 > 0``.  Only the smaller root is physical:
``0 <= ID <= min(IDSS, |VP|/RS)``.  The larger root implies ``VGS < VP``
(the classic non-physical root).

Design decisions implemented here (see docs/design.md):

* D1 -- fail-closed: if the candidate Q-point violates
  ``VDS >= VDS(sat) = VGS - VP`` the saturation model does not apply, so
  **no Q-point is reported** (``MODEL_UNSATISFIABLE``, exit code 3).
* D3 -- analytic quadratic is the production path; ``bisect_self_bias``
  is an independent cross-check used by tests / validation only.

Unit contract: IDSS in mA, VP in V (< 0), VDD in V, RD and RS in kOhm,
ID in mA, VGS/VDS in V.  ``1 mA * 1 kOhm = 1 V`` exactly.

Run:
    python src/self_bias.py --idss 8 --vp -4 --vdd 15 --rd 2 --rs 1
    python src/self_bias.py --idss 8 --vp -4 --vdd 15 --rd 2 --rs 1 --cross-check
"""

from __future__ import annotations

import argparse
import math
import sys

try:  # script mode:  python src/self_bias.py
    from jfet_model import ModelInputError, validate_params
except ImportError:  # package mode:  python -m src.self_bias
    from .jfet_model import ModelInputError, validate_params

SATURATION = "SATURATION"
MODEL_UNSATISFIABLE = "MODEL_UNSATISFIABLE"
INVALID_INPUT = "INVALID_INPUT"

EXIT_OK = 0
EXIT_INVALID_INPUT = 2
EXIT_MODEL_UNSATISFIABLE = 3

CROSS_CHECK_ATOL_MA = 1e-6

DEFAULT_IDSS_MA = 8.0
DEFAULT_VP_V = -4.0
DEFAULT_VDD_V = 15.0
DEFAULT_RD_KOHM = 2.0
DEFAULT_RS_KOHM = 1.0


def _check_bias_param(name: str, value: float, *, allow_zero: bool) -> None:
    if not math.isfinite(value):
        raise ModelInputError(f"{name} must be a finite number, got {value!r}")
    if allow_zero:
        if value < 0.0:
            raise ModelInputError(f"{name} must be >= 0, got {value!r}")
    elif value <= 0.0:
        raise ModelInputError(f"{name} must be > 0, got {value!r}")


def validate_bias_params(
    idss_ma: float, vp_v: float, vdd_v: float, rd_kohm: float, rs_kohm: float
) -> None:
    """Validate the five engineering parameters (FR-03)."""
    validate_params(idss_ma, vp_v)
    _check_bias_param("VDD", vdd_v, allow_zero=False)
    _check_bias_param("RD", rd_kohm, allow_zero=False)
    _check_bias_param("RS", rs_kohm, allow_zero=True)


def self_bias_coefficient(rs_kohm: float, vp_v: float) -> float:
    """Return ``a = RS / |VP|`` (dimensionless because mA*kOhm = V)."""
    return rs_kohm / abs(vp_v)


def analytic_roots(idss_ma: float, vp_v: float, rs_kohm: float) -> list[float]:
    """Return the real roots of the self-bias quadratic, ascending (mA).

    ``RS = 0`` collapses the equation to ``ID = IDSS`` and returns ``[IDSS]``.
    """
    validate_params(idss_ma, vp_v)
    _check_bias_param("RS", rs_kohm, allow_zero=True)

    if rs_kohm == 0.0:
        return [idss_ma]

    a = self_bias_coefficient(rs_kohm, vp_v)
    quad_a = idss_ma * a * a
    quad_b = -(2.0 * idss_ma * a + 1.0)
    quad_c = idss_ma

    discriminant = quad_b * quad_b - 4.0 * quad_a * quad_c
    if discriminant < 0.0:  # cannot happen (4*IDSS*a + 1 > 0); kept as a guard
        raise ModelInputError(
            f"self-bias quadratic has no real root (discriminant {discriminant!r})"
        )
    sqrt_disc = math.sqrt(discriminant)
    r1 = (-quad_b - sqrt_disc) / (2.0 * quad_a)
    r2 = (-quad_b + sqrt_disc) / (2.0 * quad_a)
    return sorted((r1, r2))


def quadratic_coefficients(
    idss_ma: float, vp_v: float, rs_kohm: float
) -> tuple[float, float, float]:
    """Return ``(A, B, C)`` of ``A*ID^2 + B*ID + C = 0`` for reporting."""
    validate_params(idss_ma, vp_v)
    _check_bias_param("RS", rs_kohm, allow_zero=True)
    a = self_bias_coefficient(rs_kohm, vp_v)
    return idss_ma * a * a, -(2.0 * idss_ma * a + 1.0), idss_ma


def solve_analytic(idss_ma: float, vp_v: float, rs_kohm: float) -> float:
    """Return the physically valid self-bias drain current in mA.

    Valid root: ``0 <= ID <= min(IDSS, |VP|/RS)``, i.e. ``VP <= VGS <= 0``.
    """
    roots = analytic_roots(idss_ma, vp_v, rs_kohm)
    if rs_kohm == 0.0:
        return idss_ma

    id_max = min(idss_ma, abs(vp_v) / rs_kohm)
    tolerance = 1e-12
    valid = [r for r in roots if -tolerance <= r <= id_max + tolerance]
    if not valid:
        raise ModelInputError(
            "no physically valid self-bias root in 0 <= ID <= "
            f"{id_max!r} mA (roots: {roots!r})"
        )
    return max(0.0, min(valid))


def bisect_self_bias(
    idss_ma: float,
    vp_v: float,
    rs_kohm: float,
    *,
    tol_ma: float = 1e-12,
    max_iter: int = 200,
) -> tuple[float, int]:
    """Independent numeric cross-check: bisection on the bias residual.

    Solves ``f(ID) = ID - IDSS*(1 - a*ID)^2 = 0`` in the bracket
    ``[0, min(IDSS, |VP|/RS)]``.  ``f`` is strictly increasing on that bracket,
    ``f(0) = -IDSS < 0`` and ``f(upper) > 0``, so the bracket always contains
    exactly the physical root.  Used for validation evidence only (D3).

    Returns ``(id_ma, iterations)``.
    """
    validate_params(idss_ma, vp_v)
    _check_bias_param("RS", rs_kohm, allow_zero=True)

    if rs_kohm == 0.0:
        return idss_ma, 0

    a = self_bias_coefficient(rs_kohm, vp_v)

    def residual(id_ma: float) -> float:
        return id_ma - idss_ma * (1.0 - a * id_ma) ** 2

    low, high = 0.0, min(idss_ma, 1.0 / a)
    if residual(low) > 0.0 or residual(high) < 0.0:
        raise ModelInputError(
            "bisection bracket failed: expected f(0) < 0 and f(upper) > 0"
        )

    for iteration in range(1, max_iter + 1):
        mid = 0.5 * (low + high)
        value = residual(mid)
        if value == 0.0:
            return mid, iteration
        if value < 0.0:
            low = mid
        else:
            high = mid
        if high - low <= tol_ma:
            return 0.5 * (low + high), iteration
    return 0.5 * (low + high), max_iter


def classify_region(vds_v: float, vds_sat_v: float) -> str:
    """Return ``SATURATION`` or ``MODEL_UNSATISFIABLE`` (fail-closed, D1)."""
    return SATURATION if vds_v >= vds_sat_v else MODEL_UNSATISFIABLE


def resolve_q_point(
    idss_ma: float,
    vp_v: float,
    vdd_v: float,
    rd_kohm: float,
    rs_kohm: float,
    *,
    cross_check: bool = False,
) -> dict:
    """Solve and classify the DC operating point.

    Result keys (Output Contract, docs/design.md section 6.3):

    ``status``, ``idq_ma``, ``vgsq_v``, ``vdsq_v``, ``vds_sat_v``, ``message``
    plus diagnostics that stay available even in the fail-closed case:
    ``candidate_idq_ma``, ``candidate_vgsq_v``, ``candidate_vdsq_v`` and
    ``vds_observed_v``.

    When ``status == MODEL_UNSATISFIABLE`` the three Q-point fields are
    ``None``: the operating point does not exist inside the saturation model,
    so no value is published for use (D1).
    """
    validate_bias_params(idss_ma, vp_v, vdd_v, rd_kohm, rs_kohm)

    candidate_id = solve_analytic(idss_ma, vp_v, rs_kohm)
    # "+ 0.0" folds IEEE -0.0 into 0.0 so reports never print "-0.000 V".
    candidate_vgs = -candidate_id * rs_kohm + 0.0
    candidate_vds = vdd_v - candidate_id * (rd_kohm + rs_kohm)
    vds_sat = candidate_vgs - vp_v
    status = classify_region(candidate_vds, vds_sat)

    if status == SATURATION:
        message = (
            f"valid Q-point: VDS = {candidate_vds:.3f} V >= "
            f"VDS_sat = {vds_sat:.3f} V"
        )
    else:
        detail = ""
        if candidate_vds < 0.0:
            detail = " (VDS < 0 is not physically realizable)"
        message = (
            f"MODEL_UNSATISFIABLE: VDS = {candidate_vds:.3f} V < "
            f"VDS_sat = {vds_sat:.3f} V -- Shockley saturation model not "
            f"applicable, no Q-point reported{detail}"
        )

    result = {
        "status": status,
        "idq_ma": candidate_id if status == SATURATION else None,
        "vgsq_v": candidate_vgs if status == SATURATION else None,
        "vdsq_v": candidate_vds if status == SATURATION else None,
        "vds_sat_v": vds_sat,
        "vds_observed_v": candidate_vds,
        "candidate_idq_ma": candidate_id,
        "candidate_vgsq_v": candidate_vgs,
        "candidate_vdsq_v": candidate_vds,
        "message": message,
    }

    if cross_check:
        bisected_id, iterations = bisect_self_bias(idss_ma, vp_v, rs_kohm)
        result["cross_check"] = {
            "idq_ma": bisected_id,
            "iterations": iterations,
            "abs_diff_ma": abs(bisected_id - candidate_id),
            "within_tolerance": abs(bisected_id - candidate_id)
            <= CROSS_CHECK_ATOL_MA,
        }
    return result


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="self_bias",
        description="Solve the N-channel JFET DC self-bias Q-point "
                    "(VGS = -ID*RS, Shockley saturation model) and classify "
                    "the operating region.",
        allow_abbrev=False,
    )
    parser.add_argument("--idss", type=float, default=DEFAULT_IDSS_MA,
                        help="IDSS in mA (> 0)")
    parser.add_argument("--vp", type=float, default=DEFAULT_VP_V,
                        help="VP in V (< 0 for N-channel)")
    parser.add_argument("--vdd", type=float, default=DEFAULT_VDD_V,
                        help="supply VDD in V (> 0)")
    parser.add_argument("--rd", type=float, default=DEFAULT_RD_KOHM,
                        help="drain resistor RD in kOhm (> 0)")
    parser.add_argument("--rs", type=float, default=DEFAULT_RS_KOHM,
                        help="source resistor RS in kOhm (>= 0)")
    parser.add_argument("--cross-check", action="store_true",
                        help="also solve with bisection and compare (D3)")
    return parser


def main(argv: list[str] | None = None) -> int:
    args = _build_parser().parse_args(argv)

    try:
        result = resolve_q_point(
            args.idss, args.vp, args.vdd, args.rd, args.rs,
            cross_check=args.cross_check,
        )
    except ModelInputError as exc:
        print(f"INVALID_INPUT: {exc}", file=sys.stderr)
        return EXIT_INVALID_INPUT

    print("N-channel JFET self-bias Q-point (DC, saturation model)")
    print(
        f"  parameters : IDSS = {args.idss:.3f} mA, VP = {args.vp:.3f} V, "
        f"VDD = {args.vdd:.3f} V, RD = {args.rd:.3f} kOhm, "
        f"RS = {args.rs:.3f} kOhm"
    )

    if args.rs == 0.0:
        print("  self-bias  : RS = 0 -> VGS = 0 V, ID = IDSS (degenerate case)")
    else:
        a = self_bias_coefficient(args.rs, args.vp)
        quad_a, quad_b, quad_c = quadratic_coefficients(args.idss, args.vp, args.rs)
        print(f"  self-bias a = RS/|VP| = {a:.5f}")
        print(
            f"  quadratic  : {quad_a:.6f}*ID^2 {quad_b:+.6f}*ID "
            f"{quad_c:+.6f} = 0  (ID in mA)"
        )
        roots = analytic_roots(args.idss, args.vp, args.rs)
        id_max = min(args.idss, abs(args.vp) / args.rs)
        for index, root in enumerate(roots):
            root_vgs = -root * args.rs
            if 0.0 <= root <= id_max:
                print(
                    f"  root #{index + 1}    : ID = {root:.6f} mA "
                    f"(VGS = {root_vgs:.3f} V) -> PHYSICAL"
                )
            else:
                print(
                    f"  root #{index + 1}    : ID = {root:.6f} mA "
                    f"(VGS = {root_vgs:.3f} V) -> rejected: VGS < VP"
                )

    print(
        f"  candidate   : IDQ = {result['candidate_idq_ma']:.3f} mA, "
        f"VGSQ = {result['candidate_vgsq_v']:.3f} V, "
        f"VDSQ = {result['candidate_vdsq_v']:.3f} V"
    )
    if result["status"] == SATURATION:
        print(
            f"  Q-point     : IDQ = {result['idq_ma']:.3f} mA, "
            f"VGSQ = {result['vgsq_v']:.3f} V, "
            f"VDSQ = {result['vdsq_v']:.3f} V"
        )
        print(
            f"  saturation  : VDS = {result['vds_observed_v']:.3f} V >= "
            f"VDS_sat = {result['vds_sat_v']:.3f} V -> PASS"
        )
    else:
        print("  Q-point     : none reported (fail-closed, design D1)")
        print(
            f"  saturation  : VDS = {result['vds_observed_v']:.3f} V < "
            f"VDS_sat = {result['vds_sat_v']:.3f} V -> FAIL"
        )

    cross = result.get("cross_check")
    if cross is not None:
        verdict = "PASS" if cross["within_tolerance"] else "FAIL"
        print(
            f"  cross-check : bisection IDQ = {cross['idq_ma']:.9f} mA "
            f"({cross['iterations']} iterations), "
            f"|analytic - bisection| = {cross['abs_diff_ma']:.3e} mA "
            f"(atol {CROSS_CHECK_ATOL_MA:.0e}) -> {verdict}"
        )

    print(f"  status      : {result['status']}")
    print(f"  message     : {result['message']}")

    return EXIT_OK if result["status"] == SATURATION else EXIT_MODEL_UNSATISFIABLE


if __name__ == "__main__":
    raise SystemExit(main())
