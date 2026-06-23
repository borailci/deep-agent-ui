// [2026-06-08] Why: starter prompts shared by chat + battle; one question per indexed repo, sampled at random. Changed: new shared data module.

export interface StarterQuestion {
  repo: string;
  q: string;
}

// One question per SWE-QA repository (15 total).
export const QUESTION_POOL: StarterQuestion[] = [
  { repo: "flask", q: "How does Flask handle JSON serialization and the ensure_ascii option?" },
  { repo: "django", q: "How does Django build and execute a QuerySet in the ORM?" },
  { repo: "requests", q: "How does the requests Session persist cookies across requests?" },
  { repo: "scikit-learn", q: "How does a scikit-learn Pipeline chain transformers and the final estimator?" },
  { repo: "sympy", q: "How does SymPy simplify symbolic expressions internally?" },
  { repo: "pytest", q: "How does pytest discover and collect test functions?" },
  { repo: "sphinx", q: "How does Sphinx resolve cross-references between documents?" },
  { repo: "conan", q: "How does Conan resolve and build a package dependency graph?" },
  { repo: "matplotlib", q: "How does Matplotlib route a figure to different rendering backends?" },
  { repo: "streamlink", q: "How does Streamlink resolve a URL to the right stream plugin?" },
  { repo: "xarray", q: "How does xarray align datasets with differing coordinates?" },
  { repo: "astropy", q: "How does Astropy convert between coordinate frames?" },
  { repo: "pylint", q: "How does Pylint build the AST and run its checkers over it?" },
  { repo: "sqlfluff", q: "How does SQLFluff parse SQL into a lint-able syntax tree?" },
  { repo: "reflex", q: "How does Reflex compile Python components into a React frontend?" },
];

/** Return `count` random questions from the pool (no repeats). */
export function sampleQuestions(count = 4): StarterQuestion[] {
  const shuffled = [...QUESTION_POOL].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}
