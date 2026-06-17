/**
 * Synthetic Data Generator (Time-Series)
 * Port of the Python generate_synthetic_data() function.
 *
 * Generates a synthetic time-series dataset representing R&D projects over 4 quarters.
 */

const THERAPEUTIC_AREAS = ['Oncology', 'Rare Diseases', 'Neurology', 'Vaccines', 'Immunoscience'];
const REGIONS = ['Budapest Hub', 'Paris HQ', 'Boston R&D'];
const STAGES = ['Pre-clinical', 'Phase I', 'Phase II', 'Phase III'];
const QUARTERS = ['Q1 2026', 'Q2 2026', 'Q3 2026', 'Q4 2026'];

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randUniform(min, max) {
  return Math.random() * (max - min) + min;
}

export default function generateSyntheticData(numBaseProjects = 500) {
  const data = [];

  for (let i = 1; i <= numBaseProjects; i++) {
    const projectId = `PRJ-${randInt(1000, 9999)}-${String(i).padStart(4, '0')}`;
    const ta = randChoice(THERAPEUTIC_AREAS);
    const region = randChoice(REGIONS);
    const stage = randChoice(STAGES);
    const reqFtes = randInt(5, 50);
    const allocFtes = randInt(2, 55);
    const baseBudget = randUniform(500, 10000);
    const wacc = randUniform(0.07, 0.12);

    for (let qIdx = 0; qIdx < QUARTERS.length; qIdx++) {
      const fluctuation = randUniform(-0.05, 0.15);
      const currentBudget = baseBudget * Math.pow(1 + fluctuation, qIdx);

      data.push({
        Project_ID: projectId,
        Therapeutic_Area: ta,
        Region: region,
        Stage: stage,
        Quarter: QUARTERS[qIdx],
        Required_FTEs: reqFtes,
        Allocated_FTEs: allocFtes,
        Budget_USD_k: Math.round(currentBudget * 100) / 100,
        WACC: wacc,
        FTE_Variance: allocFtes - reqFtes,
      });
    }
  }

  return data;
}
