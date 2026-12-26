import type { ChapterDefinition, SkillDefinition } from '../types';

export const CHAPTERS: ChapterDefinition[] = [
  { id: 1, rangeLabel: 'No. 1 – 10', title: '第1章：5指の基礎と均等なタッチ', subtitle: 'ハ長調中心・レガートと姿勢づくり' },
  { id: 2, rangeLabel: 'No. 11 – 20', title: '第2章：指の独立とリズムの安定', subtitle: 'シンプルな拍子感と粒ぞろいの音' },
  { id: 3, rangeLabel: 'No. 21 – 30', title: '第3章：音階（スケール）への導入', subtitle: '親指くぐりとスムーズなポジション移動' },
  { id: 4, rangeLabel: 'No. 31 – 40', title: '第4章：表現力と軽やかなスタッカート', subtitle: 'G・F・D長調とアーティキュレーション' },
  { id: 5, rangeLabel: 'No. 41 – 50', title: '第5章：装飾音・アルペジオ・歌う旋律', subtitle: '和音の響きと音楽的なフレージング' },
  { id: 6, rangeLabel: 'No. 51 – 60', title: '第6章：多彩な調性と左手の自立', subtitle: '♯/♭の増加・行進曲や舞曲のリズム' },
  { id: 7, rangeLabel: 'No. 61 – 70', title: '第7章：素早いパッセージと重音', subtitle: '3度・6度の響きとスピードアップ' },
  { id: 8, rangeLabel: 'No. 71 – 80', title: '第8章：高度なリズムと細かな指さばき', subtitle: '16分音符・シンコペーション・同音連打' },
  { id: 9, rangeLabel: 'No. 81 – 90', title: '第9章：豊かな表現と広域ポジション', subtitle: '短調の表現・広い分散和音・手の交差' },
  { id: 10, rangeLabel: 'No. 91 – 100', title: '第10章：総仕上げ（30番への架け橋）', subtitle: '全技術の統合と流麗なヴィルトゥオーゾ基礎' },
];

export const SKILLS: SkillDefinition[] = [
  { id: 'five_finger', label: '5指の独立', shortLabel: '5指独立', description: 'ポジションを保ち5本すべての指を均等に動かす基礎力' },
  { id: 'legato', label: 'レガート奏法', shortLabel: 'レガート', description: '音を滑らかにつなぎ、フレーズを美しく保つ技術' },
  { id: 'scale', label: '音階（スケール）', shortLabel: '音階', description: '親指のくぐり・指越えを自然に行う流麗な音階' },
  { id: 'arpeggio', label: '分散和音', shortLabel: 'アルペジオ', description: '和音を滑らかに広げて弾く手首の柔軟性と移動' },
  { id: 'repeated_notes', label: '同音連打', shortLabel: '同音連打', description: '同じ音を軽やかに・歯切れよく連続打鍵する技術' },
  { id: 'staccato', label: 'スタッカート', shortLabel: 'スタッカート', description: '手首の脱力と指先のはじきによる軽快な音切り' },
  { id: 'left_hand', label: '左手の独立', shortLabel: '左手強化', description: '伴奏の安定と左手の旋律・パッセージの自律性' },
  { id: 'rhythm', label: 'リズム・付点', shortLabel: 'リズム', description: '付点・シンコペーション・3連符などの正確な拍感' },
  { id: 'ornament', label: '装飾音・トリル', shortLabel: '装飾音', description: '前打音・ターン・トリルを軽やかに織り込む技術' },
  { id: 'chords', label: '重音・和音', shortLabel: '重音和音', description: '3度・6度・和音の同時打鍵とバランス調整' },
  { id: 'cantabile', label: '歌う表現', shortLabel: '表現力', description: '旋律を浮き立たせ強弱と呼吸を作る音楽性' },
  { id: 'leap', label: '跳躍・移動', shortLabel: '跳躍移動', description: 'ポジション移動や手の交差を正確に着地させる技術' },
];

export const SKILL_MAP: Record<SkillDefinition['id'], SkillDefinition> = SKILLS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<SkillDefinition['id'], SkillDefinition>,
);
