// Map every plan.json shot id to a view and a builder. Builders receive the master timeline.
import {HookView, buildHook, TitleView, buildTitle, ChapterView, buildChapter, VideoView, buildVideo, VIDEO_IDS,
  ExperimentView, buildExperiment, SkillView, buildSkill, OutroView, buildOutro, buildSubs} from './scenes.jsx';
export const SHOT_VIEWS = {hook: HookView, title: TitleView, ch_admin: ChapterView, exp_card: ExperimentView, skill: SkillView, outro: OutroView,
  ...Object.fromEntries(VIDEO_IDS.map(id => [id, VideoView]))};
export const SHOT_BUILDERS = {hook: buildHook, title: buildTitle, ch_admin: buildChapter, exp_card: buildExperiment, skill: buildSkill, outro: buildOutro,
  ...Object.fromEntries(VIDEO_IDS.map(id => [id, buildVideo(id)])), subs: buildSubs};
