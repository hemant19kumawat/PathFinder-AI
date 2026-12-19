import { Career } from '../models/Career.js';

const EDUCATION_STAGE_LABELS = [
  { value: 'after_10th', label: 'After 10th' },
  { value: 'after_12th', label: 'After 12th' },
  { value: 'graduation', label: 'Graduation' },
  { value: 'post_graduation', label: 'Post-Graduation' },
  { value: 'skill_based', label: 'Skill-Based' },
];

export async function listCareers(req, res, next) {
  try {
    const { q = '', stage = '', stream = '', category = '', budget = '', sort = 'title', page = 1, limit = 24 } = req.query;

    const filter = {};

    if (q.trim()) {
      const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [
        { title: regex },
        { shortSummary: regex },
        { overview: regex },
        { category: regex },
        { requiredSkills: regex },
        { jobRoles: regex },
        { tags: regex },
      ];
    }

    if (stage.trim()) {
      filter.educationStages = stage.trim();
    }
    if (stream.trim()) {
      filter.streams = stream.trim();
    }
    if (category.trim()) {
      filter.category = category.trim();
    }
    if (budget.trim()) {
      filter.budgetLevel = budget.trim();
    }

    const sortMap = {
      title: { title: 1 },
      newest: { createdAt: -1 },
      demand: { 'futureScope.demandTrend': 1, title: 1 },
    };

    const numericPage = Math.max(1, Number(page) || 1);
    const numericLimit = Math.min(50, Math.max(1, Number(limit) || 24));
    const skip = (numericPage - 1) * numericLimit;

    const [careers, total, categories, streams, budgetLevels] = await Promise.all([
      Career.find(filter)
        .sort(sortMap[sort] || sortMap.title)
        .skip(skip)
        .limit(numericLimit)
        .select(
          'title slug shortSummary category educationStages streams requiredSkills jobRoles salaryRange futureScope estimatedTotalDuration budgetLevel officialLinks'
        )
        .lean(),
      Career.countDocuments(filter),
      Career.distinct('category'),
      Career.distinct('streams'),
      Career.distinct('budgetLevel'),
    ]);

    res.json({
      careers,
      pagination: {
        total,
        page: numericPage,
        limit: numericLimit,
        totalPages: Math.ceil(total / numericLimit),
      },
      facets: {
        stages: EDUCATION_STAGE_LABELS,
        categories: categories.sort(),
        streams: streams.sort(),
        budgetLevels: budgetLevels.sort(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function compareCareers(req, res, next) {
  try {
    const rawSlugs = String(req.query.slugs || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const uniqueSlugs = [...new Set(rawSlugs)].slice(0, 3);
    if (uniqueSlugs.length < 2) {
      return res.status(400).json({ message: 'Please provide at least 2 (and up to 3) career slugs to compare.' });
    }

    const docs = await Career.find({ slug: { $in: uniqueSlugs } }).lean();
    const bySlug = new Map(docs.map((doc) => [doc.slug, doc]));
    const ordered = uniqueSlugs.map((slug) => bySlug.get(slug)).filter(Boolean);

    if (ordered.length < 2) {
      return res.status(404).json({ message: 'One or more requested careers were not found for comparison.' });
    }

    res.json({ careers: ordered });
  } catch (err) {
    next(err);
  }
}

export async function getCareerBySlug(req, res, next) {
  try {
    const career = await Career.findOne({ slug: req.params.slug.toLowerCase() }).lean();
    if (!career) {
      return res.status(404).json({ message: 'Career not found.' });
    }
    res.json({ career });
  } catch (err) {
    next(err);
  }
}

export async function getSavedCareers(req, res, next) {
  try {
    await req.user.populate({
      path: 'savedCareers',
      select: 'title slug shortSummary category educationStages budgetLevel estimatedTotalDuration',
    });
    res.json({ savedCareers: req.user.savedCareers });
  } catch (err) {
    next(err);
  }
}

export async function toggleSaveCareer(req, res, next) {
  try {
    const career = await Career.findById(req.params.id);
    if (!career) {
      return res.status(404).json({ message: 'Career not found.' });
    }

    const alreadySaved = req.user.savedCareers.some((id) => id.equals(career._id));
    if (alreadySaved) {
      req.user.savedCareers = req.user.savedCareers.filter((id) => !id.equals(career._id));
    } else {
      req.user.savedCareers.push(career._id);
    }

    await req.user.save();
    res.json({
      saved: !alreadySaved,
      savedCareers: req.user.savedCareers,
    });
  } catch (err) {
    next(err);
  }
}
