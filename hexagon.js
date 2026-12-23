// The 6x6 hexagon: six criteria, six questions each, one 0-5 measure per question.
// Edit this file to change what Ophynia asks and how it scores. Nothing else needs to change.
// low = what earns 0-1, mid = 2-3, high = 4-5. A high score is always favourable.
// `metric` marks a question that is calculated from publication data instead of being judged by AI.

const q = (ask, check, low, mid, high, metric) => ({ ask, check, low, mid, high, ...(metric && { metric }) });

export const HEXAGON = [
  { key: 'literature', short: 'Literature', title: 'Literature identified', questions: [
    q('Does it exist?', 'Papers, patents, datasets and trials found.', 'Fewer than 10 publications', '10 to 999 publications', '1,000 publications or more', 'volume'),
    q('The quantity and score of sources', 'Number of sources, quality score of each.', 'No review, few highly cited works', 'Some reviews, citation impact near the world average', 'Many reviews, citation impact above the world average', 'quality'),
    q('Was it used in any public use (application)?', 'Products, trials or policies using it.', 'No known use outside the lab', 'Pilots, trials or limited use', 'Established products, practices or policies'),
    q('How was the evolution?', 'Publications per year, key turning points.', 'Losing ground compared with science as a whole', 'Following science as a whole', 'Growing faster than science as a whole', 'evolution'),
    q('What was used to confirm the results? Is the score reliable?', 'Methods, sample size, replication.', 'Isolated or unreplicated results', 'Several studies, mixed methods or small samples', 'Large, replicated or synthesised evidence'),
    q('What can we suggest as partial or full annexes to what exists?', 'Gaps, missing data, open questions.', 'No clear addition can be named', 'Possible additions, loosely defined', 'Specific, documented additions to make'),
  ] },
  { key: 'simplicity', short: 'Simplicity', title: 'Possibility to simplify the problem', questions: [
    q('Can we simplify the question and split it?', 'Independent parts or sub-questions.', 'Parts cannot be separated', 'Can be split, with strong links between parts', 'Splits into independent, testable parts'),
    q('How many variables really matter?', 'Key factors, and those to leave out.', 'Unknown or too many to control', 'Main factors known, some uncertain', 'A few dominant factors, well identified'),
    q('Is there a simpler model to test it?', 'Lab, computer or small-scale models.', 'No usable model', 'Models exist with known limits', 'Accepted, accessible models'),
    q('Can it be explained simply?', 'One-sentence summary, clear terms.', 'No agreed definition', 'Clear to specialists', 'Clear to a non-specialist in one sentence'),
    q('What do we lose when we simplify it?', 'Assumptions made, limits of validity.', 'The result would no longer be valid', 'Losses are real but partly known', 'Losses are small and well documented'),
    q('Which part should we solve first?', 'Impact, effort, order of the steps.', 'No obvious starting point', 'Several candidates, no clear priority', 'One clear first step with high impact'),
  ] },
  { key: 'sources', short: 'Sources', title: 'Research sources existence', questions: [
    q('Is there data?', 'Public datasets, registries, biobanks.', 'No dataset, or one or two', '3 to 29 datasets indexed', '30 datasets or more indexed', 'datasets'),
    q('Can we access the sources and reuse them?', 'Licenses, fees, privacy rules.', 'Less than 40% is open access', '40% to 79% is open access', '80% or more is open access', 'openness'),
    q('Which methods and tools already exist?', 'Protocols, software, equipment.', 'Methods must be invented', 'Methods exist but need adapting', 'Standard methods and tools are available'),
    q('Who are the experts?', 'Labs, authors, networks.', 'Fewer than 5 institutions', '5 to 49 institutions', '50 institutions or more', 'experts'),
    q('Are the sources reliable and up to date?', 'Origin, update date, known errors.', 'Old, contested or unclear origin', 'Mixed quality or age', 'Recent, traceable and consistent'),
    q('Which sources are still missing?', 'Data to collect, experts to find.', 'Essential sources are missing', 'Useful sources are missing', 'Only minor sources are missing'),
  ] },
  { key: 'applicability', short: 'Applicability', title: 'Visibility on applicability', questions: [
    q('Who needs it?', 'Users, sectors and needs concerned.', 'No identified user', 'Users identified, need not measured', 'Clear users with a documented need'),
    q('Where can it be used in practice?', 'Settings and conditions of use.', 'No realistic setting', 'Possible settings, untested', 'Defined settings, already tested'),
    q('How close is it to being used in real life?', 'Maturity level, from idea to product.', 'Idea or basic principle', 'Prototype or trial stage', 'Ready for use or already in use'),
    q('Which rules apply?', 'Regulations, standards, ethics.', 'Rules unknown or blocking', 'Rules known, path is long', 'Clear path, already followed by others'),
    q('Can it work at a larger scale, and at what cost?', 'Production, price, resources.', 'Not scalable, or cost unknown', 'Scalable with major effort or cost', 'Scaling shown at an acceptable cost'),
    q('What could stop people from using it?', 'Cost, training, trust, habits.', 'Major barriers with no answer', 'Barriers known, partly manageable', 'Few barriers, or answers exist'),
  ] },
  { key: 'opportunities', short: 'Opportunities', title: 'Opportunities and challenges identified', questions: [
    q('What can we gain?', 'Knowledge, social and economic value.', 'Little or unclear gain', 'Useful gain in one area', 'Large, documented gain'),
    q('What are the main obstacles today?', 'Technical, financial, legal limits.', 'Blocking or unknown obstacles', 'Known obstacles, partial solutions', 'Known obstacles with solutions under way'),
    q('Who else is working on this problem?', 'Competing teams, products, patents.', 'No room left, or nobody to learn from', 'Active field, position unclear', 'Active field with a clear space to fill'),
    q('Is it the right time?', 'Funding calls, trends, new tools.', 'Too early or too late', 'Some favourable signs', 'Recent tools, demand or policy make it timely'),
    q('How likely and how serious are the risks?', 'Probability, impact of each risk.', 'Serious and likely, or unknown', 'Moderate, partly controlled', 'Limited, or well controlled'),
    q('Do the gains outweigh the challenges?', 'Gains and risks, side by side.', 'Challenges dominate', 'Balanced or uncertain', 'Gains clearly dominate'),
  ] },
  { key: 'framework', short: 'Framework', title: 'Possibility to create a clear framework with a gaps bridge', questions: [
    q('What do we know?', 'Confirmed facts and results.', 'Few confirmed facts', 'A base of facts with open debates', 'A solid, shared base of facts'),
    q('Where are the gaps, and what causes them?', 'Missing data, methods or links.', 'Gaps are not identified', 'Gaps listed, causes unclear', 'Gaps and causes are documented'),
    q('What can bridge each of these gaps?', 'A method, study or partner per gap.', 'No known way to bridge them', 'Ideas for some gaps', 'A concrete way for each main gap'),
    q('What are the steps?', 'Tasks, order, deadlines.', 'Steps cannot be defined yet', 'Main steps known, order uncertain', 'Clear, ordered steps'),
    q('How will we know that it works?', 'Indicators, success thresholds.', 'No indicator', 'Indicators without agreed thresholds', 'Accepted indicators and thresholds'),
    q('Can others reuse it and improve it?', 'Documentation and examples.', 'Hard to reproduce', 'Reusable with effort', 'Documented, open and reproducible'),
  ] },
];

HEXAGON.forEach((c, i) => c.questions.forEach((x, j) => { x.id = `${i + 1}.${j + 1}`; }));

// A criterion needs at least this many answered questions to get a score.
export const MIN_ANSWERS = 3;

// Thresholds: the score is the number of steps reached (0 to 5).
export const STEPS = {
  works: [1, 10, 100, 1000, 10000],
  reviews: [1, 3, 10, 30, 100],
  top10: [0.025, 0.05, 0.1, 0.15, 0.2], // share of works among the 10% most cited of their field and year; the world average is 10%
  growth: [0.5, 0.8, 0.95, 1.1, 1.5],   // growth over 3 full years, divided by the growth of all science
  datasets: [1, 3, 10, 30, 100],
  openness: [0.15, 0.4, 0.6, 0.8, 0.95],
  institutions: [1, 5, 20, 50, 200],
};

// The panel. Each assessor scores alone, without seeing the others.
export const PANEL = [
  { key: 'method', name: 'Methodologist', view: 'You are a research methodologist. Weigh study design, sample size, bias, replication and the strength of the evidence.' },
  { key: 'field', name: 'Field scientist', view: 'You are an experienced scientist of this field. Weigh mechanisms, models, technical feasibility and what is really known.' },
  { key: 'use', name: 'Translation expert', view: 'You are an expert in bringing research into use. Weigh users, regulation, ethics, cost, scale and adoption.' },
];
