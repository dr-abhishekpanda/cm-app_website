/* High risk or everybody (Rose 1985): what two ways of prevention do about a risk factor that everybody has more or less of. No DOM here.
 * Checked against numerical integration in SciPy (tests/ref/population.json).
 *
 * The factor is the usual systolic blood pressure, spread over the people by a normal distribution. From `floor` upwards each `per` mmHg
 * more doubles the risk of death, and below it the risk stays the same. Lewington 2002, one million adults: at ages 40 to 69 twice the
 * deaths from heart disease for every 20 mmHg, from 115 mmHg on; for stroke a little more than twice. */
import { normal } from './dist.js';

/** How many times the risk changes with `by` mmHg. */
export const riskRatio = (by, per = 20) => 2 ** (by / per);

/** The risk carried by everybody, and by the people from `cut` upwards, in units of the risk at `floor`. */
function carried({ mean, sd, cut, floor, per }) {
  const a = Math.LN2 / per, grow = Math.exp(a * (mean - floor) + (a * sd) ** 2 / 2), above = (x) => grow * normal.sf((x - mean - a * sd * sd) / sd);
  return { all: normal.cdf((floor - mean) / sd) + above(floor), above: above(cut) };
}

/** Share of the people at `cut` or more, and share of the deaths that come from them. */
export function whoDies({ mean, sd, cut, floor = 115, per = 20 }) {
  const c = carried({ mean, sd, cut, floor, per });
  return { people: normal.sf((cut - mean) / sd), deaths: c.above / c.all };
}

/** Deaths prevented, as a share of all, by two strategies:
 *   everybody: the pressure of everybody falls by `shift` mmHg;
 *   highRisk:  the share `treated` of the people at `cut` or more has it lowered by `drop` mmHg (cut - drop must not be below floor). */
export function twoStrategies({ mean, sd, cut, shift, treated, drop, floor = 115, per = 20 }) {
  const now = carried({ mean, sd, cut, floor, per }), after = carried({ mean: mean - shift, sd, cut, floor, per });
  return { everybody: 1 - after.all / now.all, highRisk: cut - drop >= floor ? (now.above / now.all) * treated * (1 - riskRatio(-drop, per)) : NaN };
}
