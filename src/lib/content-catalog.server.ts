import { getPublishedLesson } from "./learning.data.functions";
import { lessons } from "../data/lessons";
import { ALL_UP_CHAPTERS } from "../tensorium/lib/content-service";
import { parseLatexNodes } from "../tensorium/lib/document-compiler";
import { blockKey, contentHash, type ContentBlock } from "./content-rollout";

export async function getContentCatalog(slug: string) {
  const lesson = await getPublishedLesson({ data: slug });
  if (!lesson) return null;
  const compiled = ALL_UP_CHAPTERS.find((item) => item.slug === slug);
  const useCompiled =
    compiled &&
    lessons.find((item) => item.slug === slug)?.revisionId ===
      lesson.revisionId;
  const blocks: ContentBlock[] = [];
  const source = useCompiled
    ? compiled.source
    : JSON.stringify(lesson.sections);
  if (useCompiled) {
    parseLatexNodes(compiled.source, compiled.title).forEach((node, index) => {
      if (node.type === "paragraph")
        blocks.push({
          key: blockKey(index, node.text),
          original: node.text,
          kind: "paragraph",
        });
      if (node.type === "figure")
        blocks.push({
          key: blockKey(index, node.src),
          original: node.src,
          kind: "illustration",
        });
      if (node.type === "widget")
        blocks.push({
          key: blockKey(index, node.name),
          original: node.name,
          kind: "illustration",
        });
    });
  } else
    lesson.sections.forEach((section, index) => {
      if (section.kind === "paragraph" || section.kind === "callout")
        blocks.push({
          key: blockKey(index, section.text),
          original: section.text,
          kind: "paragraph",
        });
    });
  return {
    lesson,
    version: `${lesson.revisionId}:${contentHash(source)}`,
    blocks,
  };
}
