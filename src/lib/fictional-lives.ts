export interface FictionalLife {
  id: string;
  name: string;
  country: string;
  language: "en" | "fr" | "ja";
  bio: string;
  date: string;
  title: string;
  body: string;
}

/** Authored fiction, not member accounts or simulated user activity. */
export const FICTIONAL_LIVES: readonly FictionalLife[] = [
  {
    id: "maya", name: "Maya Bennett", country: "Canada", language: "en",
    bio: "A fictional teacher finding her way through parenthood and the small rituals that hold a family together.",
    date: "2026-11-28", title: "The recipe with no measurements",
    body: "I called Mum to ask how much cinnamon goes into her apple cake. ‘Until it smells like home,’ she said.\n\nMy daughter stood beside me, holding the same chipped bowl I used as a child. We made a mess. The cake sank in the middle. Three generations laughed over the phone.\n\nI used to think a legacy had to be something extraordinary. Tonight it was a warm kitchen, a familiar voice, and a recipe I finally remembered to write down.",
  },
  {
    id: "daniel", name: "Daniel Okafor", country: "United Kingdom", language: "en",
    bio: "A fictional father and gardener rediscovering ordinary joys during recovery.",
    date: "2026-11-25", title: "A whole afternoon of ordinary",
    body: "After months of hospital appointments, I spent today planting bulbs with my son. I had to sit down twice. He quietly brought the pots closer to my chair.\n\nWe didn't talk about being brave. We talked about worms and whether flowers get lonely.\n\nI don't know what next spring will look like. But today we put something in the earth because we hoped to see it grow. That felt like enough.",
  },
  {
    id: "claire", name: "Claire Moreau", country: "France", language: "fr",
    bio: "Une libraire fictive qui garde les voix, les lettres et les petits bonheurs de sa famille.",
    date: "2026-11-27", title: "La voix dans le vieux téléphone",
    body: "En rangeant un tiroir, j'ai retrouvé un message de mon père : « Prends une écharpe, il fait froid. » Rien d'exceptionnel. Juste neuf secondes.\n\nJe l'ai appelé. Nous avons parlé du jardin et du chat du voisin. Puis je lui ai dit que j'aimais sa façon de prendre soin de moi, même à distance. Il a ri, un peu gêné.\n\nOn attend parfois les grands moments pour dire les choses importantes. Aujourd'hui, neuf secondes m'ont rappelé de ne pas attendre.",
  },
  {
    id: "samira", name: "Samira Benali", country: "Morocco", language: "fr",
    bio: "Une architecte fictive qui raconte les départs, les retrouvailles et la mémoire des lieux.",
    date: "2026-11-23", title: "La maison tient dans une valise",
    body: "Ma mère m'a donné une petite boîte avant mon départ. À l'intérieur : une photo floue, une clé qui n'ouvre plus rien et un morceau de tissu brodé.\n\n« Pour que tu n'oublies pas », a-t-elle murmuré. Mais ce n'est pas le souvenir qui m'inquiétait. C'était de manquer les jours ordinaires : le thé trop chaud, les conversations depuis la cuisine.\n\nCe soir, dans mon nouvel appartement, j'ai posé la boîte sur la table. Puis j'ai appelé la maison. La distance n'a pas disparu. Mais elle est devenue moins silencieuse.",
  },
  {
    id: "haruka", name: "佐藤 はるか", country: "Japan", language: "ja",
    bio: "祖母との時間や、日常の小さな幸せを綴る架空の写真家。",
    date: "2026-11-26", title: "祖母の手と、みかんの香り",
    body: "久しぶりに祖母の家へ行った。こたつの上には、いつものようにみかんが置いてあった。\n\n祖母はゆっくり皮をむき、半分を私の手にのせた。その手が、子どものころより小さく見えた。私はスマートフォンをしまって、隣に座り直した。\n\n特別な話はしなかった。庭の花のこと、明日の天気のこと。それでも帰り道、胸がいっぱいになった。残しておきたいのは、写真だけではない。あの声と、みかんの香りと、急がずに過ごした時間だ。",
  },
  {
    id: "ren", name: "田中 蓮", country: "Japan", language: "ja",
    bio: "子育てと故郷の思い出を記録する架空の料理人。",
    date: "2026-11-22", title: "父になって、思い出したこと",
    body: "娘が初めて一人で靴を履いた。左右は逆だったけれど、誇らしそうに笑っていた。\n\nその姿を見て、雨の日に玄関で待ってくれた父を思い出した。急かさず、できるまでそばにいてくれた人。今なら、その静かな優しさが少し分かる。\n\n今夜、父に電話をした。「あのころ、待ってくれてありがとう」と言うと、父は「覚えてないなあ」と笑った。忘れるほど当たり前にくれた愛を、私はまだ覚えている。",
  },
];

export const FICTIONAL_LANGUAGE_LABEL = { en: "English", fr: "Français", ja: "日本語" } as const;