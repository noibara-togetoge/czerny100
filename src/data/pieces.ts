import type { BeatUnit, PieceMaster, SkillId, TimeSignature } from '../types';

type RawPiece = [
  id: number,
  tempoMarking: string,
  timeSignature: TimeSignature,
  keySignature: string,
  defaultBpm: number,
  beatUnit: BeatUnit,
  skills: SkillId[],
  focusPoint: string,
];

// ツェルニー100番練習曲（Op.139）全100曲マスタデータ
// ※ 出版社（全音・春秋社・ペータース等）により指定テンポが異なる場合があるため、
//    アプリ上で手元の楽譜に合わせて目標BPM・拍子を自由に上書き可能です。
const RAW_PIECES: RawPiece[] = [
  // Ch.1 (1-10): 5指の基礎と均等なタッチ
  [1, 'Moderato', '4/4', 'C major', 100, 'quarter', ['five_finger', 'legato'], '5本の指を鍵盤に保ち、手首を力ませず均等な音量で弾く'],
  [2, 'Allegretto', '4/4', 'C major', 112, 'quarter', ['five_finger', 'staccato'], '8分音符の粒を揃え、軽やかな打鍵と正確な拍を意識する'],
  [3, 'Moderato', '4/4', 'C major', 100, 'quarter', ['five_finger', 'left_hand'], '両手の動きを丁寧に合わせ、4・5の指が弱くならないよう支える'],
  [4, 'Andantino', '3/4', 'C major', 84, 'quarter', ['legato', 'cantabile'], '3拍子の柔らかな揺れを感じ、メロディを途切れさせず歌わせる'],
  [5, 'Allegretto', '2/4', 'C major', 108, 'quarter', ['five_finger', 'scale'], '軽快な2拍子で小節頭のアクセントを感じながら滑らかに動かす'],
  [6, 'Allegro vivace', '4/4', 'C major', 120, 'quarter', ['five_finger', 'staccato'], '勢いで走らないよう拍の頭を揃えて、指先を素早く離す'],
  [7, 'Allegretto', '3/4', 'C major', 108, 'quarter', ['legato', 'left_hand'], '左手の伴奏を重くしすぎず、右手のフレーズの山を作る'],
  [8, 'Allegretto con moto', '2/4', 'C major', 112, 'quarter', ['five_finger', 'rhythm'], 'スラーの終わりをそっと抜き、歯切れよいリズムを保つ'],
  [9, 'Allegro', '4/4', 'C major', 120, 'quarter', ['arpeggio', 'five_finger'], '分散和音の形を手全体でつかみ、不要な指のバタつきを減らす'],
  [10, 'Allegro molto', '4/4', 'C major', 126, 'quarter', ['chords', 'left_hand'], '左手の和音を同じタイミングで鳴らし、軽快な推進力を出す'],

  // Ch.2 (11-20): 指の独立とリズムの安定
  [11, 'Moderato', '4/4', 'C major', 104, 'quarter', ['five_finger', 'legato'], '左右それぞれの役割を意識し、音の重なりや途切れを防ぐ'],
  [12, 'Allegretto', '3/4', 'C major', 112, 'quarter', ['scale', 'rhythm'], '3拍子の1拍目を軽く支え、音の粒を真珠のように揃える'],
  [13, 'Allegro', '2/4', 'C major', 116, 'quarter', ['staccato', 'five_finger'], 'スタッカートとレガートの対比をはっきり弾き分ける'],
  [14, 'Andante', '4/4', 'C major', 80, 'quarter', ['cantabile', 'legato'], '急がず呼吸を感じて、長い音符の響きを最後まで聴く'],
  [15, 'Allegretto', '6/8', 'C major', 72, 'dotted-quarter', ['rhythm', 'legato'], '6/8拍子は2拍子系の大きな揺れで捉え、付点四分音符単位で感じる'],
  [16, 'Allegro', '4/4', 'C major', 120, 'quarter', ['left_hand', 'five_finger'], '左手の細かい動きが主役になる箇所を明瞭に粒立てる'],
  [17, 'Moderato', '2/4', 'G major', 104, 'quarter', ['scale', 'five_finger'], '初の♯（ファ♯）を確実に捉え、黒鍵でも手首の高さを保つ'],
  [18, 'Allegretto', '3/4', 'G major', 112, 'quarter', ['legato', 'cantabile'], 'ト長調の明るい響きを活かし、フレーズの頂点へ向けてクレッシェンド'],
  [19, 'Allegro', '4/4', 'C major', 124, 'quarter', ['arpeggio', 'rhythm'], 'アルベルティ・バス等の伴奏を均一にし、右手の旋律を浮かび上がらせる'],
  [20, 'Moderato', '4/4', 'F major', 100, 'quarter', ['rhythm', 'legato'], 'シ♭の運指を確認し、タイやシンコペーションの拍を見失わない'],

  // Ch.3 (21-30): 音階（スケール）への導入
  [21, 'Allegretto', '2/4', 'F major', 112, 'quarter', ['scale', 'legato'], '親指を早めに準備してくぐらせ、肘が外に張らないよう注意'],
  [22, 'Allegro', '4/4', 'C major', 120, 'quarter', ['scale', 'five_finger'], '上昇・下降の音階でテンポが揺れないようメトロノームと密着する'],
  [23, 'Andantino', '3/4', 'G major', 84, 'quarter', ['cantabile', 'chords'], '重音や和音のトップノート（上の音）を少し際立たせて歌う'],
  [24, 'Allegro', '2/4', 'C major', 120, 'quarter', ['repeated_notes', 'staccato'], '同音連打は指を替えて軽やかに、鍵盤が戻る感触を待つ'],
  [25, 'Allegretto', '4/4', 'G major', 114, 'quarter', ['scale', 'left_hand'], '左手のスケールでも親指くぐりを滑らかに、音が大きく飛び出ないよう制御'],
  [26, 'Vivace', '3/8', 'C major', 66, 'dotted-quarter', ['rhythm', 'staccato'], '3/8拍子は1小節1拍の軽快な流れで捉え、軽やかに跳ねる'],
  [27, 'Moderato', '4/4', 'F major', 104, 'quarter', ['legato', 'chords'], '和音進行の変化を耳で聴きながら、滑らかなレガートを維持する'],
  [28, 'Allegro', '2/4', 'C major', 124, 'quarter', ['arpeggio', 'scale'], '音階と分散和音の切り替え部分で指が転ばないよう部分練習する'],
  [29, 'Andante', '6/8', 'G major', 64, 'dotted-quarter', ['cantabile', 'legato'], '舟歌のようにゆったり揺れる6/8拍子。弱音のコントロールを磨く'],
  [30, 'Allegro vivace', '4/4', 'C major', 128, 'quarter', ['scale', 'left_hand'], '第3章のまとめ。両手の軽快な掛け合いを一定のテンポで通す'],

  // Ch.4 (31-40): 表現力と軽やかなスタッカート
  [31, 'Moderato', '4/4', 'D major', 104, 'quarter', ['scale', 'five_finger'], 'ファ♯・ド♯の配置に慣れ、手の位置を奥寄りに構えて安定させる'],
  [32, 'Allegretto', '3/4', 'D major', 112, 'quarter', ['staccato', 'rhythm'], '軽快な3拍子のスタッカート。手首を柔らかくバネのように使う'],
  [33, 'Allegro', '2/4', 'G major', 120, 'quarter', ['repeated_notes', 'five_finger'], '素早い同音連打と音階の接続を脱力してこなす'],
  [34, 'Andantino', '4/4', 'A minor', 84, 'quarter', ['cantabile', 'legato'], '短調ならではの陰影を意識し、導音（ソ♯）の響きを丁寧に弾く'],
  [35, 'Allegretto', '6/8', 'F major', 76, 'dotted-quarter', ['rhythm', 'staccato'], '弾むような6/8拍子のリズム。スキップするような軽快さを保つ'],
  [36, 'Allegro', '4/4', 'C major', 124, 'quarter', ['chords', 'staccato'], '和音スタッカートで腕を固めず、打鍵直後に力を抜く'],
  [37, 'Moderato', '3/4', 'G major', 100, 'quarter', ['ornament', 'cantabile'], '装飾音符で拍が伸びないよう、主音に向かって軽く添える'],
  [38, 'Allegro', '2/4', 'F major', 122, 'quarter', ['left_hand', 'arpeggio'], '左手の伴奏パターンを自動化して、右手の表現に余裕を作る'],
  [39, 'Allegretto', '4/4', 'D major', 114, 'quarter', ['scale', 'legato'], '2オクターブに及ぶ動きでも指使いを迷わないよう反復する'],
  [40, 'Allegro scherzando', '2/4', 'F major', 120, 'quarter', ['staccato', 'cantabile'], '愛らしく軽快に。半終止でテンポが落ちず、強拍が粗くならないよう注意'],

  // Ch.5 (41-50): 装飾音・アルペジオ・歌う旋律
  [41, 'Moderato', '4/4', 'Bb major', 100, 'quarter', ['scale', 'five_finger'], 'シ♭・ミ♭の黒鍵で指が滑らないよう指腹を少し寝かせて安定させる'],
  [42, 'Allegro comodo', '2/4', 'D major', 108, 'quarter', ['ornament', 'legato'], 'トリルや細かい連符を常にレガートで柔らかく。まずは遅く粒を揃える'],
  [43, 'Allegro', '4/4', 'C major', 126, 'quarter', ['arpeggio', 'leap'], '和音の展開形を素早く見抜き、ポジション移動を視線で先読みする'],
  [44, 'Andante', '3/4', 'Bb major', 78, 'quarter', ['cantabile', 'legato'], '温かみのある変ロ長調の響き。伴奏とメロディの音量バランスを極める'],
  [45, 'Allegretto', '6/8', 'G major', 76, 'dotted-quarter', ['rhythm', 'arpeggio'], '流れるような6/8拍子のアルペジオ。手首の小さな円運動を意識する'],
  [46, 'Allegro', '4/4', 'C major', 124, 'quarter', ['chords', 'rhythm'], '3度・6度の重音を同時に揃えて鳴らし、力強いリズムを刻む'],
  [47, 'Andantino', '6/8', 'F major', 66, 'dotted-quarter', ['ornament', 'cantabile'], '装飾音を含む歌うメロディ。焦らず優雅にフレージングを描く'],
  [48, 'Allegro vivace', '2/4', 'G major', 128, 'quarter', ['scale', 'staccato'], '高速なパッセージでも拍の頭を見失わず、軽快な推進力をキープ'],
  [49, 'Moderato', '4/4', 'A major', 104, 'quarter', ['five_finger', 'legato'], '♯3つ（ファ・ド・ソ♯）のポジションを頭と指に定着させる'],
  [50, 'Allegro', '4/4', 'C major', 126, 'quarter', ['arpeggio', 'left_hand'], '折り返し地点の第50番！両手の分散和音とスケールの総合練習'],

  // Ch.6 (51-60): 多彩な調性と左手の自立
  [51, 'Allegretto', '3/4', 'A major', 112, 'quarter', ['legato', 'ornament'], '優美な3拍子。小さな装飾音を拍に食い込ませず上品に弾く'],
  [52, 'Moderato alla Marcia', '4/4', 'E major', 108, 'quarter', ['rhythm', 'chords'], '華やかな行進曲。付点リズムが3連符のように甘くならないよう鋭く刻む'],
  [53, 'Allegro', '2/4', 'D minor', 120, 'quarter', ['left_hand', 'scale'], 'ニ短調の緊張感を保ち、左手の動きをくっきり明瞭に弾く'],
  [54, 'Andantino', '6/8', 'Eb major', 66, 'dotted-quarter', ['cantabile', 'legato'], '♭3つの豊かな響き。黒鍵のタッチを深くしすぎず柔らかく歌う'],
  [55, 'Allegro', '4/4', 'Eb major', 120, 'quarter', ['arpeggio', 'rhythm'], '変ホ長調のアルペジオ。親指の着地位置を確実に覚える'],
  [56, 'Allegretto', '2/4', 'G major', 116, 'quarter', ['repeated_notes', 'staccato'], '軽やかな同音連打。手首を固めず同じ音でもニュアンスを付ける'],
  [57, 'Vivace', '3/8', 'F major', 72, 'dotted-quarter', ['scale', 'rhythm'], '軽快な3/8拍子。1小節単位の大きなリズム感で颯爽と駆け抜ける'],
  [58, 'Moderato', '4/4', 'E minor', 100, 'quarter', ['left_hand', 'cantabile'], '左手が旋律を歌う箇所を意識し、右手の伴奏を控えめに支える'],
  [59, 'Allegro', '3/4', 'D major', 124, 'quarter', ['leap', 'chords'], '左手のバスと和音の跳躍を、鍵盤を見すぎず距離感で掴む'],
  [60, 'Allegro vivace', '4/4', 'C major', 132, 'quarter', ['scale', 'arpeggio'], '速いテンポでのスケール連続。1拍ごとに小さな脱力を入れる'],

  // Ch.7 (61-70): 素早いパッセージと重音
  [61, 'Allegro', '4/4', 'G major', 124, 'quarter', ['chords', 'legato'], '3度の連続を滑らかにつなぐ。指使いを固定して迷いをなくす'],
  [62, 'Allegretto', '2/4', 'Bb major', 114, 'quarter', ['rhythm', 'staccato'], '付点とスタッカートが織りなす軽快なリズムを正確に保つ'],
  [63, 'Andante cantabile', '3/4', 'Eb major', 76, 'quarter', ['cantabile', 'ornament'], '叙情的な歌い回し。クレッシェンドとディミヌエンドの幅を広く取る'],
  [64, 'Allegro', '4/4', 'A major', 124, 'quarter', ['scale', 'five_finger'], 'シャープ系のスケールを軽快に。肘と手首を連動させて横移動する'],
  [65, 'Allegretto', '6/8', 'D major', 78, 'dotted-quarter', ['arpeggio', 'left_hand'], '左手の広い伴奏と右手の軽やかな旋律のバランスを整える'],
  [66, 'Allegro molto', '2/4', 'C major', 132, 'quarter', ['repeated_notes', 'scale'], '急速なパッセージ。まずは1拍4音のまとまりでリズム変奏練習をする'],
  [67, 'Moderato', '4/4', 'G minor', 100, 'quarter', ['chords', 'cantabile'], 'ト短調の深い表現。和声の変化に合わせて音色の明暗を変える'],
  [68, 'Allegro', '3/4', 'F major', 124, 'quarter', ['leap', 'staccato'], '軽やかな跳躍と着地。移動前に次の鍵盤へ手を素早く運ぶ'],
  [69, 'Allegretto grazioso', '2/4', 'Ab major', 108, 'quarter', ['legato', 'ornament'], '♭4つの柔らかな響き。黒鍵を活かして指を自然にフィットさせる'],
  [70, 'Allegro vivace', '4/4', 'C major', 132, 'quarter', ['left_hand', 'scale'], '両手ユニゾンや反進行のスケールを寸分違わず揃える'],

  // Ch.8 (71-80): 高度なリズムと細かな指さばき
  [71, 'Allegro', '4/4', 'G major', 126, 'quarter', ['rhythm', 'five_finger'], '16分音符の細かな刻みが転ばないよう、拍の頭を明確に意識する'],
  [72, 'Allegretto', '3/4', 'E major', 114, 'quarter', ['arpeggio', 'legato'], 'ホ長調の輝く響き。分散和音の最高音を美しく響かせる'],
  [73, 'Allegro', '2/4', 'A minor', 124, 'quarter', ['rhythm', 'staccato'], 'シンコペーションのアクセントを正確に決め、推進力を失わない'],
  [74, 'Andantino', '4/4', 'F major', 84, 'quarter', ['cantabile', 'chords'], '内声と外声のバランス。複数の声部を独立して聴き分ける練習'],
  [75, 'Vivace', '6/8', 'D major', 84, 'dotted-quarter', ['scale', 'rhythm'], '疾走感のある6/8拍子。軽いタッチで音のもたつきを防ぐ'],
  [76, 'Allegro', '4/4', 'Bb major', 124, 'quarter', ['repeated_notes', 'left_hand'], '左右の素早い連打と掛け合い。指先を鍵盤近くに構えてムダを省く'],
  [77, 'Moderato', '3/4', 'C minor', 100, 'quarter', ['chords', 'rhythm'], 'ハ短調の劇的な響き。重音と付点リズムを堂々と響かせる'],
  [78, 'Allegro', '2/4', 'Eb major', 124, 'quarter', ['ornament', 'scale'], '短いトリル・プラルトリラーを拍の中に軽快に収める'],
  [79, 'Allegretto', '4/4', 'A major', 116, 'quarter', ['leap', 'arpeggio'], '手の交差や広いポジション移動を、肘の柔軟な動きで滑らかに処理'],
  [80, 'Allegro vivace', '4/4', 'G major', 134, 'quarter', ['scale', 'staccato'], '第8章の集大成。高速パッセージの中で強弱のコントラストを付ける'],

  // Ch.9 (81-90): 豊かな表現と広域ポジション
  [81, 'Allegro', '4/4', 'F major', 126, 'quarter', ['arpeggio', 'five_finger'], '広い音域を駆け上がる分散和音。手首を横に送りスムーズにつなぐ'],
  [82, 'Allegretto moderato', '2/4', 'D minor', 110, 'quarter', ['arpeggio', 'left_hand'], '短調・長調の移ろいを感じながら、繊細なアルペジオを均一に弾く'],
  [83, 'Allegro', '3/4', 'Ab major', 120, 'quarter', ['cantabile', 'arpeggio'], '華麗なワルツ風の歌い回し。左手伴奏の1拍目を深く、2・3拍目を軽く'],
  [84, 'Vivace', '2/4', 'C major', 132, 'quarter', ['scale', 'ornament'], '半音階的なパッセージと装飾音。指の独立を保ち濁らせない'],
  [85, 'Andante', '6/8', 'E minor', 64, 'dotted-quarter', ['cantabile', 'legato'], '情感豊かなホ短調。フレーズの終わりを急がず余韻を聴く'],
  [86, 'Allegro', '4/4', 'D major', 128, 'quarter', ['chords', 'leap'], '和音の連続と跳躍。手首のクッションを使って硬い音を防ぐ'],
  [87, 'Allegretto', '3/8', 'Bb major', 74, 'dotted-quarter', ['rhythm', 'staccato'], '軽妙な3/8拍子。休符をしっかり聴いてリズムにキレを出す'],
  [88, 'Allegro', '4/4', 'Eb major', 126, 'quarter', ['left_hand', 'scale'], '左手の急速な音階パッセージ。右手に負けない明瞭な粒立ちを作る'],
  [89, 'Moderato', '4/4', 'G major', 108, 'quarter', ['ornament', 'chords'], '重音と装飾音の組み合わせ。力まず優雅な古典派スタイルで弾く'],
  [90, 'Allegro vivace', '2/4', 'A major', 132, 'quarter', ['scale', 'arpeggio'], 'いよいよ残り10曲！爽快なスピード感と正確さを両立させる'],

  // Ch.10 (91-100): 総仕上げ（30番への架け橋）
  [91, 'Allegro', '4/4', 'C major', 130, 'quarter', ['scale', 'five_finger'], '長い16分音符の連続。呼吸を止めず、拍のまとまりで大きく捉える'],
  [92, 'Allegretto', '6/8', 'G major', 80, 'dotted-quarter', ['leap', 'staccato'], '軽やかな跳躍と手の交差。余裕のある美しいフォームを心がける'],
  [93, 'Allegro', '3/4', 'F minor', 120, 'quarter', ['cantabile', 'arpeggio'], 'ヘ短調のドラマチックな表現。♭4つの音型を安定して歌い上げる'],
  [94, 'Allegro molto', '2/4', 'D major', 134, 'quarter', ['repeated_notes', 'staccato'], '華やかな同音連打と高速スケール。軽快なキレ味を追求する'],
  [95, 'Andante espressivo', '4/4', 'Ab major', 76, 'quarter', ['cantabile', 'chords'], '深い表現力が求められる緩徐曲。和声の色彩変化を丁寧に味わう'],
  [96, 'Allegro', '4/4', 'E major', 128, 'quarter', ['arpeggio', 'left_hand'], '両手交互の華麗な分散和音。継ぎ目が聞こえないほど滑らかに繋ぐ'],
  [97, 'Vivace', '3/8', 'G major', 78, 'dotted-quarter', ['scale', 'rhythm'], 'ツェルニー30番に迫る俊敏な指さばき。脱力とスピードの両立'],
  [98, 'Allegro', '4/4', 'Bb major', 130, 'quarter', ['chords', 'ornament'], '重音・トリル・アルペジオが交錯する総合エチュード。区切って攻略'],
  [99, 'Allegro vivace', '2/4', 'F major', 134, 'quarter', ['scale', 'leap'], 'ゴール直前！軽快な跳躍と流麗な音階を自信を持って弾き切る'],
  [100, 'Allegro brillante', '4/4', 'C major', 136, 'quarter', ['scale', 'arpeggio'], '栄光の最終曲・第100番！これまでの全技術を結集し輝かしく制覇しよう'],
];

export const PIECES: PieceMaster[] = RAW_PIECES.map(
  ([id, tempoMarking, timeSignature, keySignature, defaultBpm, beatUnit, skills, focusPoint]) => ({
    id,
    chapter: Math.ceil(id / 10),
    tempoMarking,
    timeSignature,
    keySignature,
    defaultBpm,
    beatUnit,
    skills,
    focusPoint,
  }),
);

export const PIECE_MAP: Record<number, PieceMaster> = PIECES.reduce(
  (acc, piece) => {
    acc[piece.id] = piece;
    return acc;
  },
  {} as Record<number, PieceMaster>,
);
