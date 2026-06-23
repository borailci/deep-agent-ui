// [2026-06-09] Why: agents end answers with a "Source files" list of repo-relative
// paths but no inline code. Changed: parse that section so the UI can render the paths
// as clickable references backed by file content already retrieved in the thread.

export interface ParsedSources {
  /** Answer text with the trailing "Source files" section removed. */
  body: string;
  /** Repo-relative paths listed under the section. */
  paths: string[];
}

/** Strip list markers, backticks, markdown links and trailing prose from a line. */
function cleanPath(line: string): string | null {
  let s = line.replace(/^[-*+]\s+/, "").trim(); // list marker
  const link = s.match(/\[[^\]]*\]\(([^)]+)\)/); // [text](path)
  if (link) s = link[1];
  s = s.replace(/`/g, "").trim();
  // A path may be followed by " — description" or ": note"; keep the first token.
  s = s.split(/\s|—|–|:/)[0].trim();
  s = s.replace(/[.,;]+$/, "");
  if (!s) return null;
  // Looks path-like: has a slash or a file extension.
  if (s.includes("/") || /\.\w{1,6}$/.test(s)) return s;
  return null;
}

const HEADING_RE = /^\s*(?:#{1,6}\s*)?\**\s*source files?\b\**\s*:?\s*(.*)$/i;

/**
 * Extract a trailing "Source files" section from an answer.
 * Returns the body without it plus the listed paths. If no section is found,
 * `body` is the original content and `paths` is empty.
 */
export function extractSourceFiles(content: string): ParsedSources {
  const lines = content.split("\n");
  let start = -1;
  let inlineRest = "";
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(HEADING_RE);
    if (m) {
      start = i;
      inlineRest = m[1] ?? "";
      break;
    }
  }
  if (start === -1) return { body: content, paths: [] };

  const paths: string[] = [];
  // Path listed on the same line as the heading ("Source files: a/b.py").
  if (inlineRest.trim()) {
    const p = cleanPath(inlineRest.trim());
    if (p) paths.push(p);
  }
  for (let i = start + 1; i < lines.length; i++) {
    const raw = lines[i].trim();
    if (raw === "") {
      if (paths.length) break;
      continue;
    }
    if (/^#{1,6}\s/.test(lines[i])) break; // next heading ends the section
    const p = cleanPath(raw);
    if (p) paths.push(p);
    else if (paths.length) break; // a non-path line after paths ends the section
  }

  if (paths.length === 0) return { body: content, paths: [] };
  const body = lines.slice(0, start).join("\n").trimEnd();
  return { body, paths };
}
