import { ASTROLOGICAL_POINTS_MAP } from '../constants/astrology';

export type AstrologySection = {
  key: string;
  title: string;
  content: string;
};

export type AstrologyExplanationData = {
  title: string;
  subtitle?: string;
  sections: AstrologySection[];
};

type PointData = {
  sign_num: number;
  abs_pos: number;
  house?: number;
  retrograde?: boolean;
};

type HouseData = {
  sign_num: number;
  abs_pos: number;
};

type AspectData = {
  p1: number;
  p2: number;
  orbit: number;
  aspect: number;
  aspect_movement: string;
};

export type AstrologyData = {
  astrologicalPoints: Record<string, PointData>;
  houses: Record<string, HouseData>;
  aspects: AspectData[];
};

// Índices dos signos: 0 = Áries, 1 = Touro etc.
const SIGNS = [
  'Áries', 'Touro', 'Gêmeos', 'Câncer',
  'Leão', 'Virgem', 'Libra', 'Escorpião',
  'Sagitário', 'Capricórnio', 'Aquário', 'Peixes',
];

// Nomes apresentados na interface.
const POINT_NAMES: Record<string, string> = {
  sun: 'Sol',
  moon: 'Lua',
  mercury: 'Mercúrio',
  venus: 'Vênus',
  mars: 'Marte',
  jupiter: 'Júpiter',
  saturn: 'Saturno',
  uranus: 'Urano',
  neptune: 'Netuno',
  pluto: 'Plutão',
  true_node: 'Nodo Norte',
  chiron: 'Quíron',
  mean_lilith: 'Lilith',
  ascendant: 'Ascendente',
  medium_coeli: 'Meio do Céu',
};

const ASPECT_NAMES: Record<number, string> = {
  0: 'Conjunção',
  30: 'Semissextil',
  45: 'Semiquadratura',
  60: 'Sextil',
  72: 'Quintil',
  90: 'Quadratura',
  120: 'Trígono',
  135: 'Sesquiquadratura',
  144: 'Biquintil',
  150: 'Quincúncio',
  180: 'Oposição',
};

export const EXPLANATIONS: Record<string, string> = {
  
    // Sol
  'planet-sign:sun:0': 'O Sol em Áries é associado à expressão da identidade, da vitalidade e do propósito, com ênfase em iniciativa, coragem e independência.',
  'planet-sign:sun:1': 'O Sol em Touro é associado à expressão da identidade, da vitalidade e do propósito, com ênfase em estabilidade, persistência e valorização do concreto.',
  'planet-sign:sun:2': 'O Sol em Gêmeos é associado à expressão da identidade, da vitalidade e do propósito, com ênfase em curiosidade, versatilidade e troca de ideias.',
  'planet-sign:sun:3': 'O Sol em Câncer é associado à expressão da identidade, da vitalidade e do propósito, com ênfase em sensibilidade, proteção e vínculos emocionais.',
  'planet-sign:sun:4': 'O Sol em Leão é associado à expressão da identidade, da vitalidade e do propósito, com ênfase em criatividade, confiança e necessidade de expressão.',
  'planet-sign:sun:5': 'O Sol em Virgem é associado à expressão da identidade, da vitalidade e do propósito, com ênfase em análise, precisão e praticidade.',
  'planet-sign:sun:6': 'O Sol em Libra é associado à expressão da identidade, da vitalidade e do propósito, com ênfase em cooperação, diplomacia e busca de equilíbrio.',
  'planet-sign:sun:7': 'O Sol em Escorpião é associado à expressão da identidade, da vitalidade e do propósito, com ênfase em intensidade, profundidade e transformação.',
  'planet-sign:sun:8': 'O Sol em Sagitário é associado à expressão da identidade, da vitalidade e do propósito, com ênfase em expansão, liberdade e busca de sentido.',
  'planet-sign:sun:9': 'O Sol em Capricórnio é associado à expressão da identidade, da vitalidade e do propósito, com ênfase em disciplina, prudência e ambição de longo prazo.',
  'planet-sign:sun:10': 'O Sol em Aquário é associado à expressão da identidade, da vitalidade e do propósito, com ênfase em originalidade, independência e consciência coletiva.',
  'planet-sign:sun:11': 'O Sol em Peixes é associado à expressão da identidade, da vitalidade e do propósito, com ênfase em imaginação, empatia e intuição.',
  'planet-house:sun:1': 'O Sol na Casa 1 é associado à afirmação da identidade, à vitalidade pessoal e à maneira de se apresentar ao mundo.',
  'planet-house:sun:2': 'O Sol na Casa 2 é associado à construção da autoestima, à valorização dos talentos e à busca de segurança material.',
  'planet-house:sun:3': 'O Sol na Casa 3 é associado à expressão da identidade por meio da comunicação, da aprendizagem e da troca de ideias.',
  'planet-house:sun:4': 'O Sol na Casa 4 é associado à ligação entre identidade, raízes familiares, lar e vida privada.',
  'planet-house:sun:5': 'O Sol na Casa 5 é associado à criatividade, ao prazer de se expressar e ao desejo de reconhecimento.',
  'planet-house:sun:6': 'O Sol na Casa 6 é associado à realização pessoal por meio do trabalho cotidiano, dos hábitos e do serviço.',
  'planet-house:sun:7': 'O Sol na Casa 7 é associado à construção da identidade por meio de parcerias e relacionamentos importantes.',
  'planet-house:sun:8': 'O Sol na Casa 8 é associado ao autoconhecimento por meio da intimidade, dos recursos compartilhados e das transformações.',
  'planet-house:sun:9': 'O Sol na Casa 9 é associado à busca de conhecimento, filosofia, viagens e ampliação de horizontes.',
  'planet-house:sun:10': 'O Sol na Casa 10 é associado à ambição, à vocação, à carreira e à construção de reconhecimento público.',
  'planet-house:sun:11': 'O Sol na Casa 11 é associado à expressão pessoal em amizades, grupos, causas e projetos futuros.',
  'planet-house:sun:12': 'O Sol na Casa 12 é associado ao desenvolvimento da identidade por meio da introspecção e da exploração da vida interior.',
  // Lua
  'planet-sign:moon:0': 'A Lua em Áries é associada à vivência das emoções, dos instintos e das necessidades afetivas, com ênfase em iniciativa, coragem e independência.',
  'planet-sign:moon:1': 'A Lua em Touro é associada à vivência das emoções, dos instintos e das necessidades afetivas, com ênfase em estabilidade, persistência e valorização do concreto.',
  'planet-sign:moon:2': 'A Lua em Gêmeos é associada à vivência das emoções, dos instintos e das necessidades afetivas, com ênfase em curiosidade, versatilidade e troca de ideias.',
  'planet-sign:moon:3': 'A Lua em Câncer é associada à vivência das emoções, dos instintos e das necessidades afetivas, com ênfase em sensibilidade, proteção e vínculos emocionais.',
  'planet-sign:moon:4': 'A Lua em Leão é associada à vivência das emoções, dos instintos e das necessidades afetivas, com ênfase em criatividade, confiança e necessidade de expressão.',
  'planet-sign:moon:5': 'A Lua em Virgem é associada à vivência das emoções, dos instintos e das necessidades afetivas, com ênfase em análise, precisão e praticidade.',
  'planet-sign:moon:6': 'A Lua em Libra é associada à vivência das emoções, dos instintos e das necessidades afetivas, com ênfase em cooperação, diplomacia e busca de equilíbrio.',
  'planet-sign:moon:7': 'A Lua em Escorpião é associada à vivência das emoções, dos instintos e das necessidades afetivas, com ênfase em intensidade, profundidade e transformação.',
  'planet-sign:moon:8': 'A Lua em Sagitário é associada à vivência das emoções, dos instintos e das necessidades afetivas, com ênfase em expansão, liberdade e busca de sentido.',
  'planet-sign:moon:9': 'A Lua em Capricórnio é associada à vivência das emoções, dos instintos e das necessidades afetivas, com ênfase em disciplina, prudência e ambição de longo prazo.',
  'planet-sign:moon:10': 'A Lua em Aquário é associada à vivência das emoções, dos instintos e das necessidades afetivas, com ênfase em originalidade, independência e consciência coletiva.',
  'planet-sign:moon:11': 'A Lua em Peixes é associada à vivência das emoções, dos instintos e das necessidades afetivas, com ênfase em imaginação, empatia e intuição.',
  'planet-house:moon:1': 'A Lua na Casa 1 é associada à expressão visível das emoções e à forma como a pessoa se apresenta ao mundo.',
  'planet-house:moon:2': 'A Lua na Casa 2 é associada à busca de segurança emocional por meio de recursos, valores e estabilidade material.',
  'planet-house:moon:3': 'A Lua na Casa 3 é associada à comunicação afetiva, à memória cotidiana e à ligação emocional com o ambiente próximo.',
  'planet-house:moon:4': 'A Lua na Casa 4 é associada à necessidade de acolhimento, ao lar e à influência das memórias familiares.',
  'planet-house:moon:5': 'A Lua na Casa 5 é associada à expressão afetiva na criatividade, no romance e nas atividades prazerosas.',
  'planet-house:moon:6': 'A Lua na Casa 6 é associada à necessidade de segurança emocional na rotina, nos hábitos e no ambiente de trabalho.',
  'planet-house:moon:7': 'A Lua na Casa 7 é associada à necessidade de intimidade, acolhimento e reciprocidade nos relacionamentos.',
  'planet-house:moon:8': 'A Lua na Casa 8 é associada à intensidade dos sentimentos, à intimidade e à elaboração de mudanças profundas.',
  'planet-house:moon:9': 'A Lua na Casa 9 é associada à ligação emocional com crenças, estudos e experiências que ampliam horizontes.',
  'planet-house:moon:10': 'A Lua na Casa 10 é associada à influência das necessidades emocionais sobre a carreira e a imagem pública.',
  'planet-house:moon:11': 'A Lua na Casa 11 é associada à busca de pertencimento, ao apoio entre amigos e aos vínculos em grupos.',
  'planet-house:moon:12': 'A Lua na Casa 12 é associada à vida emocional interior, aos sonhos e aos sentimentos que nem sempre são expressos.',
  // Mercúrio
  'planet-sign:mercury:0': 'Mercúrio em Áries é associado à expressão do pensamento, da comunicação e da aprendizagem, com ênfase em iniciativa, coragem e independência.',
  'planet-sign:mercury:1': 'Mercúrio em Touro é associado à expressão do pensamento, da comunicação e da aprendizagem, com ênfase em estabilidade, persistência e valorização do concreto.',
  'planet-sign:mercury:2': 'Mercúrio em Gêmeos é associado à expressão do pensamento, da comunicação e da aprendizagem, com ênfase em curiosidade, versatilidade e troca de ideias.',
  'planet-sign:mercury:3': 'Mercúrio em Câncer é associado à expressão do pensamento, da comunicação e da aprendizagem, com ênfase em sensibilidade, proteção e vínculos emocionais.',
  'planet-sign:mercury:4': 'Mercúrio em Leão é associado à expressão do pensamento, da comunicação e da aprendizagem, com ênfase em criatividade, confiança e necessidade de expressão.',
  'planet-sign:mercury:5': 'Mercúrio em Virgem é associado à expressão do pensamento, da comunicação e da aprendizagem, com ênfase em análise, precisão e praticidade.',
  'planet-sign:mercury:6': 'Mercúrio em Libra é associado à expressão do pensamento, da comunicação e da aprendizagem, com ênfase em cooperação, diplomacia e busca de equilíbrio.',
  'planet-sign:mercury:7': 'Mercúrio em Escorpião é associado à expressão do pensamento, da comunicação e da aprendizagem, com ênfase em intensidade, profundidade e transformação.',
  'planet-sign:mercury:8': 'Mercúrio em Sagitário é associado à expressão do pensamento, da comunicação e da aprendizagem, com ênfase em expansão, liberdade e busca de sentido.',
  'planet-sign:mercury:9': 'Mercúrio em Capricórnio é associado à expressão do pensamento, da comunicação e da aprendizagem, com ênfase em disciplina, prudência e ambição de longo prazo.',
  'planet-sign:mercury:10': 'Mercúrio em Aquário é associado à expressão do pensamento, da comunicação e da aprendizagem, com ênfase em originalidade, independência e consciência coletiva.',
  'planet-sign:mercury:11': 'Mercúrio em Peixes é associado à expressão do pensamento, da comunicação e da aprendizagem, com ênfase em imaginação, empatia e intuição.',
  'planet-house:mercury:1': 'Mercúrio na Casa 1 é associado à comunicação pessoal, ao raciocínio rápido e à maneira de expressar a própria identidade.',
  'planet-house:mercury:2': 'Mercúrio na Casa 2 é associado à análise de recursos, à organização financeira e à formulação de valores pessoais.',
  'planet-house:mercury:3': 'Mercúrio na Casa 3 é associado à comunicação, à aprendizagem e à troca de informações no ambiente próximo.',
  'planet-house:mercury:4': 'Mercúrio na Casa 4 é associado à memória, às conversas familiares e à reflexão sobre as próprias raízes.',
  'planet-house:mercury:5': 'Mercúrio na Casa 5 é associado à criatividade intelectual, à expressão artística e ao prazer de comunicar ideias.',
  'planet-house:mercury:6': 'Mercúrio na Casa 6 é associado à organização de tarefas, à resolução de problemas e à comunicação no trabalho.',
  'planet-house:mercury:7': 'Mercúrio na Casa 7 é associado ao diálogo nas parcerias, às negociações e à compreensão de diferentes perspectivas.',
  'planet-house:mercury:8': 'Mercúrio na Casa 8 é associado à investigação de temas complexos, às conversas íntimas e à análise de recursos compartilhados.',
  'planet-house:mercury:9': 'Mercúrio na Casa 9 é associado aos estudos superiores, à filosofia, às viagens e à comunicação de ideias amplas.',
  'planet-house:mercury:10': 'Mercúrio na Casa 10 é associado à comunicação profissional, à estratégia e à reputação intelectual.',
  'planet-house:mercury:11': 'Mercúrio na Casa 11 é associado à troca de ideias em grupos, às redes de contato e ao planejamento de projetos coletivos.',
  'planet-house:mercury:12': 'Mercúrio na Casa 12 é associado à reflexão privada, aos pensamentos reservados e à investigação do próprio inconsciente.',
  // Vênus
  'planet-sign:venus:0': 'Vênus em Áries é associada à expressão dos afetos, dos valores pessoais e do senso estético, com ênfase em iniciativa, coragem e independência.',
  'planet-sign:venus:1': 'Vênus em Touro é associada à expressão dos afetos, dos valores pessoais e do senso estético, com ênfase em estabilidade, persistência e valorização do concreto.',
  'planet-sign:venus:2': 'Vênus em Gêmeos é associada à expressão dos afetos, dos valores pessoais e do senso estético, com ênfase em curiosidade, versatilidade e troca de ideias.',
  'planet-sign:venus:3': 'Vênus em Câncer é associada à expressão dos afetos, dos valores pessoais e do senso estético, com ênfase em sensibilidade, proteção e vínculos emocionais.',
  'planet-sign:venus:4': 'Vênus em Leão é associada à expressão dos afetos, dos valores pessoais e do senso estético, com ênfase em criatividade, confiança e necessidade de expressão.',
  'planet-sign:venus:5': 'Vênus em Virgem é associada à expressão dos afetos, dos valores pessoais e do senso estético, com ênfase em análise, precisão e praticidade.',
  'planet-sign:venus:6': 'Vênus em Libra é associada à expressão dos afetos, dos valores pessoais e do senso estético, com ênfase em cooperação, diplomacia e busca de equilíbrio.',
  'planet-sign:venus:7': 'Vênus em Escorpião é associada à expressão dos afetos, dos valores pessoais e do senso estético, com ênfase em intensidade, profundidade e transformação.',
  'planet-sign:venus:8': 'Vênus em Sagitário é associada à expressão dos afetos, dos valores pessoais e do senso estético, com ênfase em expansão, liberdade e busca de sentido.',
  'planet-sign:venus:9': 'Vênus em Capricórnio é associada à expressão dos afetos, dos valores pessoais e do senso estético, com ênfase em disciplina, prudência e ambição de longo prazo.',
  'planet-sign:venus:10': 'Vênus em Aquário é associada à expressão dos afetos, dos valores pessoais e do senso estético, com ênfase em originalidade, independência e consciência coletiva.',
  'planet-sign:venus:11': 'Vênus em Peixes é associada à expressão dos afetos, dos valores pessoais e do senso estético, com ênfase em imaginação, empatia e intuição.',
  'planet-house:venus:1': 'Vênus na Casa 1 é associada ao charme pessoal, à expressão dos afetos e à valorização da aparência.',
  'planet-house:venus:2': 'Vênus na Casa 2 é associada à relação entre autoestima, conforto, valores pessoais e recursos materiais.',
  'planet-house:venus:3': 'Vênus na Casa 3 é associada ao prazer do diálogo, ao charme na comunicação e aos vínculos com o ambiente próximo.',
  'planet-house:venus:4': 'Vênus na Casa 4 é associada à busca de harmonia no lar, aos afetos familiares e à valorização do conforto doméstico.',
  'planet-house:venus:5': 'Vênus na Casa 5 é associada ao romance, à criatividade artística, ao prazer e à expressão amorosa.',
  'planet-house:venus:6': 'Vênus na Casa 6 é associada à cooperação no trabalho, à busca de harmonia na rotina e ao cuidado com o bem-estar.',
  'planet-house:venus:7': 'Vênus na Casa 7 é associada às parcerias amorosas, à reciprocidade e à busca de equilíbrio nos relacionamentos.',
  'planet-house:venus:8': 'Vênus na Casa 8 é associada à intimidade afetiva, à confiança e aos valores envolvidos nos recursos compartilhados.',
  'planet-house:venus:9': 'Vênus na Casa 9 é associada à atração por culturas, artes e experiências que ampliam horizontes.',
  'planet-house:venus:10': 'Vênus na Casa 10 é associada à diplomacia profissional, à imagem pública e à valorização estética na carreira.',
  'planet-house:venus:11': 'Vênus na Casa 11 é associada às amizades agradáveis, à harmonia nos grupos e aos ideais compartilhados.',
  'planet-house:venus:12': 'Vênus na Casa 12 é associada aos afetos reservados, aos amores idealizados e à busca de beleza na vida interior.',
  // Marte
  'planet-sign:mars:0': 'Marte em Áries é associado à expressão da iniciativa, do desejo e da assertividade, com ênfase em iniciativa, coragem e independência.',
  'planet-sign:mars:1': 'Marte em Touro é associado à expressão da iniciativa, do desejo e da assertividade, com ênfase em estabilidade, persistência e valorização do concreto.',
  'planet-sign:mars:2': 'Marte em Gêmeos é associado à expressão da iniciativa, do desejo e da assertividade, com ênfase em curiosidade, versatilidade e troca de ideias.',
  'planet-sign:mars:3': 'Marte em Câncer é associado à expressão da iniciativa, do desejo e da assertividade, com ênfase em sensibilidade, proteção e vínculos emocionais.',
  'planet-sign:mars:4': 'Marte em Leão é associado à expressão da iniciativa, do desejo e da assertividade, com ênfase em criatividade, confiança e necessidade de expressão.',
  'planet-sign:mars:5': 'Marte em Virgem é associado à expressão da iniciativa, do desejo e da assertividade, com ênfase em análise, precisão e praticidade.',
  'planet-sign:mars:6': 'Marte em Libra é associado à expressão da iniciativa, do desejo e da assertividade, com ênfase em cooperação, diplomacia e busca de equilíbrio.',
  'planet-sign:mars:7': 'Marte em Escorpião é associado à expressão da iniciativa, do desejo e da assertividade, com ênfase em intensidade, profundidade e transformação.',
  'planet-sign:mars:8': 'Marte em Sagitário é associado à expressão da iniciativa, do desejo e da assertividade, com ênfase em expansão, liberdade e busca de sentido.',
  'planet-sign:mars:9': 'Marte em Capricórnio é associado à expressão da iniciativa, do desejo e da assertividade, com ênfase em disciplina, prudência e ambição de longo prazo.',
  'planet-sign:mars:10': 'Marte em Aquário é associado à expressão da iniciativa, do desejo e da assertividade, com ênfase em originalidade, independência e consciência coletiva.',
  'planet-sign:mars:11': 'Marte em Peixes é associado à expressão da iniciativa, do desejo e da assertividade, com ênfase em imaginação, empatia e intuição.',
  'planet-house:mars:1': 'Marte na Casa 1 é associado à iniciativa pessoal, à assertividade e à maneira de defender a própria identidade.',
  'planet-house:mars:2': 'Marte na Casa 2 é associado à energia investida para obter recursos, afirmar valores e conquistar independência material.',
  'planet-house:mars:3': 'Marte na Casa 3 é associado à comunicação direta, à defesa de ideias e à rapidez nas decisões cotidianas.',
  'planet-house:mars:4': 'Marte na Casa 4 é associado à iniciativa no lar, à defesa da família e à energia investida na vida privada.',
  'planet-house:mars:5': 'Marte na Casa 5 é associado ao desejo, à conquista amorosa, à competição e à expressão criativa.',
  'planet-house:mars:6': 'Marte na Casa 6 é associado à energia aplicada ao trabalho, à iniciativa na rotina e à forma de lidar com conflitos profissionais.',
  'planet-house:mars:7': 'Marte na Casa 7 é associado à assertividade nas parcerias, à atração e à negociação de divergências.',
  'planet-house:mars:8': 'Marte na Casa 8 é associado à intensidade do desejo, à coragem diante de crises e à disputa por recursos compartilhados.',
  'planet-house:mars:9': 'Marte na Casa 9 é associado à busca ativa por conhecimento, aventura e defesa das próprias convicções.',
  'planet-house:mars:10': 'Marte na Casa 10 é associado à ambição profissional, à iniciativa na carreira e à capacidade de perseguir objetivos.',
  'planet-house:mars:11': 'Marte na Casa 11 é associado à mobilização de grupos, à defesa de causas e à ação em projetos coletivos.',
  'planet-house:mars:12': 'Marte na Casa 12 é associado à energia interior, aos conflitos difíceis de expressar e à necessidade de agir com consciência.',
  // Júpiter
  'planet-sign:jupiter:0': 'Júpiter em Áries é associado à expansão dos horizontes, das crenças e da busca de oportunidades, com ênfase em iniciativa, coragem e independência.',
  'planet-sign:jupiter:1': 'Júpiter em Touro é associado à expansão dos horizontes, das crenças e da busca de oportunidades, com ênfase em estabilidade, persistência e valorização do concreto.',
  'planet-sign:jupiter:2': 'Júpiter em Gêmeos é associado à expansão dos horizontes, das crenças e da busca de oportunidades, com ênfase em curiosidade, versatilidade e troca de ideias.',
  'planet-sign:jupiter:3': 'Júpiter em Câncer é associado à expansão dos horizontes, das crenças e da busca de oportunidades, com ênfase em sensibilidade, proteção e vínculos emocionais.',
  'planet-sign:jupiter:4': 'Júpiter em Leão é associado à expansão dos horizontes, das crenças e da busca de oportunidades, com ênfase em criatividade, confiança e necessidade de expressão.',
  'planet-sign:jupiter:5': 'Júpiter em Virgem é associado à expansão dos horizontes, das crenças e da busca de oportunidades, com ênfase em análise, precisão e praticidade.',
  'planet-sign:jupiter:6': 'Júpiter em Libra é associado à expansão dos horizontes, das crenças e da busca de oportunidades, com ênfase em cooperação, diplomacia e busca de equilíbrio.',
  'planet-sign:jupiter:7': 'Júpiter em Escorpião é associado à expansão dos horizontes, das crenças e da busca de oportunidades, com ênfase em intensidade, profundidade e transformação.',
  'planet-sign:jupiter:8': 'Júpiter em Sagitário é associado à expansão dos horizontes, das crenças e da busca de oportunidades, com ênfase em expansão, liberdade e busca de sentido.',
  'planet-sign:jupiter:9': 'Júpiter em Capricórnio é associado à expansão dos horizontes, das crenças e da busca de oportunidades, com ênfase em disciplina, prudência e ambição de longo prazo.',
  'planet-sign:jupiter:10': 'Júpiter em Aquário é associado à expansão dos horizontes, das crenças e da busca de oportunidades, com ênfase em originalidade, independência e consciência coletiva.',
  'planet-sign:jupiter:11': 'Júpiter em Peixes é associado à expansão dos horizontes, das crenças e da busca de oportunidades, com ênfase em imaginação, empatia e intuição.',
  'planet-house:jupiter:1': 'Júpiter na Casa 1 é associado à confiança pessoal, à expansão da identidade e à disposição para novas experiências.',
  'planet-house:jupiter:2': 'Júpiter na Casa 2 é associado à expansão dos recursos, à generosidade e à busca de prosperidade.',
  'planet-house:jupiter:3': 'Júpiter na Casa 3 é associado à aprendizagem ampla, à comunicação entusiasmada e à curiosidade intelectual.',
  'planet-house:jupiter:4': 'Júpiter na Casa 4 é associado à expansão do ambiente doméstico, ao apoio familiar e à busca de sentido nas raízes.',
  'planet-house:jupiter:5': 'Júpiter na Casa 5 é associado à generosidade criativa, ao entusiasmo romântico e ao prazer de celebrar a vida.',
  'planet-house:jupiter:6': 'Júpiter na Casa 6 é associado à busca de significado no trabalho, à melhoria dos hábitos e à ampliação das competências.',
  'planet-house:jupiter:7': 'Júpiter na Casa 7 é associado ao crescimento por meio de parcerias, à generosidade e à busca de acordos construtivos.',
  'planet-house:jupiter:8': 'Júpiter na Casa 8 é associado à expansão por meio da intimidade, à confiança nos recursos compartilhados e à investigação de temas profundos.',
  'planet-house:jupiter:9': 'Júpiter na Casa 9 é associado à filosofia, aos estudos superiores, às viagens e à busca de sabedoria.',
  'planet-house:jupiter:10': 'Júpiter na Casa 10 é associado à expansão profissional, ao reconhecimento e à busca de uma vocação significativa.',
  'planet-house:jupiter:11': 'Júpiter na Casa 11 é associado à participação em comunidades, à realização de grandes projetos e à ampliação das redes sociais.',
  'planet-house:jupiter:12': 'Júpiter na Casa 12 é associado ao crescimento interior, à fé, à compaixão e à busca de significado no recolhimento.',
  // Saturno
  'planet-sign:saturn:0': 'Saturno em Áries é associado à construção de disciplina, responsabilidade e maturidade, com ênfase em iniciativa, coragem e independência.',
  'planet-sign:saturn:1': 'Saturno em Touro é associado à construção de disciplina, responsabilidade e maturidade, com ênfase em estabilidade, persistência e valorização do concreto.',
  'planet-sign:saturn:2': 'Saturno em Gêmeos é associado à construção de disciplina, responsabilidade e maturidade, com ênfase em curiosidade, versatilidade e troca de ideias.',
  'planet-sign:saturn:3': 'Saturno em Câncer é associado à construção de disciplina, responsabilidade e maturidade, com ênfase em sensibilidade, proteção e vínculos emocionais.',
  'planet-sign:saturn:4': 'Saturno em Leão é associado à construção de disciplina, responsabilidade e maturidade, com ênfase em criatividade, confiança e necessidade de expressão.',
  'planet-sign:saturn:5': 'Saturno em Virgem é associado à construção de disciplina, responsabilidade e maturidade, com ênfase em análise, precisão e praticidade.',
  'planet-sign:saturn:6': 'Saturno em Libra é associado à construção de disciplina, responsabilidade e maturidade, com ênfase em cooperação, diplomacia e busca de equilíbrio.',
  'planet-sign:saturn:7': 'Saturno em Escorpião é associado à construção de disciplina, responsabilidade e maturidade, com ênfase em intensidade, profundidade e transformação.',
  'planet-sign:saturn:8': 'Saturno em Sagitário é associado à construção de disciplina, responsabilidade e maturidade, com ênfase em expansão, liberdade e busca de sentido.',
  'planet-sign:saturn:9': 'Saturno em Capricórnio é associado à construção de disciplina, responsabilidade e maturidade, com ênfase em disciplina, prudência e ambição de longo prazo.',
  'planet-sign:saturn:10': 'Saturno em Aquário é associado à construção de disciplina, responsabilidade e maturidade, com ênfase em originalidade, independência e consciência coletiva.',
  'planet-sign:saturn:11': 'Saturno em Peixes é associado à construção de disciplina, responsabilidade e maturidade, com ênfase em imaginação, empatia e intuição.',
  'planet-house:saturn:1': 'Saturno na Casa 1 é associado à construção de uma identidade madura, ao autocontrole e à responsabilidade pessoal.',
  'planet-house:saturn:2': 'Saturno na Casa 2 é associado à disciplina financeira, à prudência com recursos e à construção gradual de segurança.',
  'planet-house:saturn:3': 'Saturno na Casa 3 é associado à comunicação ponderada, ao estudo disciplinado e à responsabilidade com informações.',
  'planet-house:saturn:4': 'Saturno na Casa 4 é associado às responsabilidades familiares, à estrutura do lar e à construção de bases emocionais sólidas.',
  'planet-house:saturn:5': 'Saturno na Casa 5 é associado à expressão criativa disciplinada, à cautela romântica e ao compromisso com projetos pessoais.',
  'planet-house:saturn:6': 'Saturno na Casa 6 é associado à disciplina cotidiana, à organização do trabalho e à responsabilidade com hábitos e deveres.',
  'planet-house:saturn:7': 'Saturno na Casa 7 é associado aos compromissos duradouros, aos limites nas parcerias e à construção de confiança.',
  'planet-house:saturn:8': 'Saturno na Casa 8 é associado à gestão responsável de recursos compartilhados, à intimidade cautelosa e ao amadurecimento diante de crises.',
  'planet-house:saturn:9': 'Saturno na Casa 9 é associado ao estudo consistente, à revisão séria de crenças e à responsabilidade na busca de conhecimento.',
  'planet-house:saturn:10': 'Saturno na Casa 10 é associado à ambição de longo prazo, à autoridade e à construção gradual de reputação profissional.',
  'planet-house:saturn:11': 'Saturno na Casa 11 é associado à seleção cuidadosa de amizades, à responsabilidade em grupos e à realização gradual de objetivos.',
  'planet-house:saturn:12': 'Saturno na Casa 12 é associado ao enfrentamento de medos internos, à disciplina espiritual e à necessidade de lidar com responsabilidades ocultas.',
  // Urano
  'planet-sign:uranus:0': 'Urano em Áries é associado à busca de liberdade, originalidade e mudança, com ênfase em iniciativa, coragem e independência.',
  'planet-sign:uranus:1': 'Urano em Touro é associado à busca de liberdade, originalidade e mudança, com ênfase em estabilidade, persistência e valorização do concreto.',
  'planet-sign:uranus:2': 'Urano em Gêmeos é associado à busca de liberdade, originalidade e mudança, com ênfase em curiosidade, versatilidade e troca de ideias.',
  'planet-sign:uranus:3': 'Urano em Câncer é associado à busca de liberdade, originalidade e mudança, com ênfase em sensibilidade, proteção e vínculos emocionais.',
  'planet-sign:uranus:4': 'Urano em Leão é associado à busca de liberdade, originalidade e mudança, com ênfase em criatividade, confiança e necessidade de expressão.',
  'planet-sign:uranus:5': 'Urano em Virgem é associado à busca de liberdade, originalidade e mudança, com ênfase em análise, precisão e praticidade.',
  'planet-sign:uranus:6': 'Urano em Libra é associado à busca de liberdade, originalidade e mudança, com ênfase em cooperação, diplomacia e busca de equilíbrio.',
  'planet-sign:uranus:7': 'Urano em Escorpião é associado à busca de liberdade, originalidade e mudança, com ênfase em intensidade, profundidade e transformação.',
  'planet-sign:uranus:8': 'Urano em Sagitário é associado à busca de liberdade, originalidade e mudança, com ênfase em expansão, liberdade e busca de sentido.',
  'planet-sign:uranus:9': 'Urano em Capricórnio é associado à busca de liberdade, originalidade e mudança, com ênfase em disciplina, prudência e ambição de longo prazo.',
  'planet-sign:uranus:10': 'Urano em Aquário é associado à busca de liberdade, originalidade e mudança, com ênfase em originalidade, independência e consciência coletiva.',
  'planet-sign:uranus:11': 'Urano em Peixes é associado à busca de liberdade, originalidade e mudança, com ênfase em imaginação, empatia e intuição.',
  'planet-house:uranus:1': 'Urano na Casa 1 é associado à identidade independente, à apresentação original e à necessidade de liberdade pessoal.',
  'planet-house:uranus:2': 'Urano na Casa 2 é associado a formas pouco convencionais de gerar recursos e à revisão de valores materiais.',
  'planet-house:uranus:3': 'Urano na Casa 3 é associado a ideias originais, à comunicação independente e a mudanças na maneira de aprender.',
  'planet-house:uranus:4': 'Urano na Casa 4 é associado a modelos familiares pouco convencionais, à necessidade de liberdade no lar e a mudanças nas raízes.',
  'planet-house:uranus:5': 'Urano na Casa 5 é associado à expressão criativa original, a romances inesperados e à liberdade no prazer.',
  'planet-house:uranus:6': 'Urano na Casa 6 é associado à inovação na rotina, a métodos de trabalho alternativos e à necessidade de flexibilidade.',
  'planet-house:uranus:7': 'Urano na Casa 7 é associado a parcerias não convencionais, à valorização da autonomia e a mudanças nos relacionamentos.',
  'planet-house:uranus:8': 'Urano na Casa 8 é associado a transformações inesperadas na intimidade e nos recursos compartilhados, com necessidade de liberdade.',
  'planet-house:uranus:9': 'Urano na Casa 9 é associado a visões de mundo inovadoras, a estudos alternativos e a viagens que mudam perspectivas.',
  'planet-house:uranus:10': 'Urano na Casa 10 é associado a caminhos profissionais originais, a mudanças na carreira e ao desejo de independência pública.',
  'planet-house:uranus:11': 'Urano na Casa 11 é associado a amizades pouco convencionais, a movimentos coletivos e a projetos voltados à inovação.',
  'planet-house:uranus:12': 'Urano na Casa 12 é associado a descobertas inesperadas sobre si, à inquietação interior e à libertação de padrões inconscientes.',
  // Netuno
  'planet-sign:neptune:0': 'Netuno em Áries é associado à imaginação, à idealização e à sensibilidade espiritual, com ênfase em iniciativa, coragem e independência.',
  'planet-sign:neptune:1': 'Netuno em Touro é associado à imaginação, à idealização e à sensibilidade espiritual, com ênfase em estabilidade, persistência e valorização do concreto.',
  'planet-sign:neptune:2': 'Netuno em Gêmeos é associado à imaginação, à idealização e à sensibilidade espiritual, com ênfase em curiosidade, versatilidade e troca de ideias.',
  'planet-sign:neptune:3': 'Netuno em Câncer é associado à imaginação, à idealização e à sensibilidade espiritual, com ênfase em sensibilidade, proteção e vínculos emocionais.',
  'planet-sign:neptune:4': 'Netuno em Leão é associado à imaginação, à idealização e à sensibilidade espiritual, com ênfase em criatividade, confiança e necessidade de expressão.',
  'planet-sign:neptune:5': 'Netuno em Virgem é associado à imaginação, à idealização e à sensibilidade espiritual, com ênfase em análise, precisão e praticidade.',
  'planet-sign:neptune:6': 'Netuno em Libra é associado à imaginação, à idealização e à sensibilidade espiritual, com ênfase em cooperação, diplomacia e busca de equilíbrio.',
  'planet-sign:neptune:7': 'Netuno em Escorpião é associado à imaginação, à idealização e à sensibilidade espiritual, com ênfase em intensidade, profundidade e transformação.',
  'planet-sign:neptune:8': 'Netuno em Sagitário é associado à imaginação, à idealização e à sensibilidade espiritual, com ênfase em expansão, liberdade e busca de sentido.',
  'planet-sign:neptune:9': 'Netuno em Capricórnio é associado à imaginação, à idealização e à sensibilidade espiritual, com ênfase em disciplina, prudência e ambição de longo prazo.',
  'planet-sign:neptune:10': 'Netuno em Aquário é associado à imaginação, à idealização e à sensibilidade espiritual, com ênfase em originalidade, independência e consciência coletiva.',
  'planet-sign:neptune:11': 'Netuno em Peixes é associado à imaginação, à idealização e à sensibilidade espiritual, com ênfase em imaginação, empatia e intuição.',
  'planet-house:neptune:1': 'Netuno na Casa 1 é associado à imagem pessoal sensível, à imaginação e à tendência de idealizar a própria identidade.',
  'planet-house:neptune:2': 'Netuno na Casa 2 é associado a ideais relacionados a dinheiro e valores e à necessidade de clareza nas questões materiais.',
  'planet-house:neptune:3': 'Netuno na Casa 3 é associado à imaginação na comunicação, à intuição no aprendizado e à sensibilidade às entrelinhas.',
  'planet-house:neptune:4': 'Netuno na Casa 4 é associado à idealização do lar, à sensibilidade familiar e à busca de segurança emocional e espiritual.',
  'planet-house:neptune:5': 'Netuno na Casa 5 é associado à inspiração artística, ao romantismo idealizado e ao prazer da imaginação.',
  'planet-house:neptune:6': 'Netuno na Casa 6 é associado à sensibilidade no trabalho, à inspiração nas tarefas cotidianas e à necessidade de limites claros.',
  'planet-house:neptune:7': 'Netuno na Casa 7 é associado à idealização de parceiros, à empatia nos relacionamentos e à necessidade de discernimento.',
  'planet-house:neptune:8': 'Netuno na Casa 8 é associado à intimidade emocional profunda, à imaginação diante de crises e à atenção a limites em recursos compartilhados.',
  'planet-house:neptune:9': 'Netuno na Casa 9 é associado à espiritualidade, à imaginação filosófica e à abertura a diferentes visões de mundo.',
  'planet-house:neptune:10': 'Netuno na Casa 10 é associado à vocação inspirada, à imagem pública idealizada e à busca de propósito profissional.',
  'planet-house:neptune:11': 'Netuno na Casa 11 é associado a ideais coletivos, à empatia em grupos e à participação em projetos humanitários.',
  'planet-house:neptune:12': 'Netuno na Casa 12 é associado à imaginação profunda, aos sonhos, à compaixão e à sensibilidade aos conteúdos inconscientes.',
  // Plutão
  'planet-sign:pluto:0': 'Plutão em Áries é associado à intensidade, ao poder pessoal e à transformação profunda, com ênfase em iniciativa, coragem e independência.',
  'planet-sign:pluto:1': 'Plutão em Touro é associado à intensidade, ao poder pessoal e à transformação profunda, com ênfase em estabilidade, persistência e valorização do concreto.',
  'planet-sign:pluto:2': 'Plutão em Gêmeos é associado à intensidade, ao poder pessoal e à transformação profunda, com ênfase em curiosidade, versatilidade e troca de ideias.',
  'planet-sign:pluto:3': 'Plutão em Câncer é associado à intensidade, ao poder pessoal e à transformação profunda, com ênfase em sensibilidade, proteção e vínculos emocionais.',
  'planet-sign:pluto:4': 'Plutão em Leão é associado à intensidade, ao poder pessoal e à transformação profunda, com ênfase em criatividade, confiança e necessidade de expressão.',
  'planet-sign:pluto:5': 'Plutão em Virgem é associado à intensidade, ao poder pessoal e à transformação profunda, com ênfase em análise, precisão e praticidade.',
  'planet-sign:pluto:6': 'Plutão em Libra é associado à intensidade, ao poder pessoal e à transformação profunda, com ênfase em cooperação, diplomacia e busca de equilíbrio.',
  'planet-sign:pluto:7': 'Plutão em Escorpião é associado à intensidade, ao poder pessoal e à transformação profunda, com ênfase em intensidade, profundidade e transformação.',
  'planet-sign:pluto:8': 'Plutão em Sagitário é associado à intensidade, ao poder pessoal e à transformação profunda, com ênfase em expansão, liberdade e busca de sentido.',
  'planet-sign:pluto:9': 'Plutão em Capricórnio é associado à intensidade, ao poder pessoal e à transformação profunda, com ênfase em disciplina, prudência e ambição de longo prazo.',
  'planet-sign:pluto:10': 'Plutão em Aquário é associado à intensidade, ao poder pessoal e à transformação profunda, com ênfase em originalidade, independência e consciência coletiva.',
  'planet-sign:pluto:11': 'Plutão em Peixes é associado à intensidade, ao poder pessoal e à transformação profunda, com ênfase em imaginação, empatia e intuição.',
  'planet-house:pluto:1': 'Plutão na Casa 1 é associado à reconstrução da identidade, à presença intensa e a transformações na maneira de se afirmar.',
  'planet-house:pluto:2': 'Plutão na Casa 2 é associado a mudanças profundas nos valores, à relação com o controle material e à reconstrução da autoestima.',
  'planet-house:pluto:3': 'Plutão na Casa 3 é associado a pensamentos intensos, à comunicação investigativa e à transformação de crenças cotidianas.',
  'planet-house:pluto:4': 'Plutão na Casa 4 é associado a transformações nas raízes familiares, a dinâmicas domésticas profundas e à reconstrução da segurança emocional.',
  'planet-house:pluto:5': 'Plutão na Casa 5 é associado à expressão criativa intensa, a romances transformadores e à relação profunda com o prazer.',
  'planet-house:pluto:6': 'Plutão na Casa 6 é associado à transformação de hábitos, ao enfrentamento de dinâmicas de poder no trabalho e à busca de controle da rotina.',
  'planet-house:pluto:7': 'Plutão na Casa 7 é associado a relações intensas, a disputas de poder e à transformação por meio das parcerias.',
  'planet-house:pluto:8': 'Plutão na Casa 8 é associado à intimidade profunda, ao poder compartilhado e a processos intensos de encerramento e renovação.',
  'planet-house:pluto:9': 'Plutão na Casa 9 é associado à transformação de crenças, à investigação filosófica e à revisão profunda da visão de mundo.',
  'planet-house:pluto:10': 'Plutão na Casa 10 é associado à ambição intensa, a mudanças decisivas na carreira e à relação com poder e reconhecimento.',
  'planet-house:pluto:11': 'Plutão na Casa 11 é associado a transformações nas amizades, à influência em grupos e à revisão de projetos coletivos.',
  'planet-house:pluto:12': 'Plutão na Casa 12 é associado a processos inconscientes profundos, à confrontação de medos e à transformação interior.',
  // Nodo Norte
  'planet-sign:true_node:0': 'O Nodo Norte em Áries é associado à direção de crescimento e aos aprendizados necessários ao desenvolvimento pessoal, com ênfase em iniciativa, coragem e independência.',
  'planet-sign:true_node:1': 'O Nodo Norte em Touro é associado à direção de crescimento e aos aprendizados necessários ao desenvolvimento pessoal, com ênfase em estabilidade, persistência e valorização do concreto.',
  'planet-sign:true_node:2': 'O Nodo Norte em Gêmeos é associado à direção de crescimento e aos aprendizados necessários ao desenvolvimento pessoal, com ênfase em curiosidade, versatilidade e troca de ideias.',
  'planet-sign:true_node:3': 'O Nodo Norte em Câncer é associado à direção de crescimento e aos aprendizados necessários ao desenvolvimento pessoal, com ênfase em sensibilidade, proteção e vínculos emocionais.',
  'planet-sign:true_node:4': 'O Nodo Norte em Leão é associado à direção de crescimento e aos aprendizados necessários ao desenvolvimento pessoal, com ênfase em criatividade, confiança e necessidade de expressão.',
  'planet-sign:true_node:5': 'O Nodo Norte em Virgem é associado à direção de crescimento e aos aprendizados necessários ao desenvolvimento pessoal, com ênfase em análise, precisão e praticidade.',
  'planet-sign:true_node:6': 'O Nodo Norte em Libra é associado à direção de crescimento e aos aprendizados necessários ao desenvolvimento pessoal, com ênfase em cooperação, diplomacia e busca de equilíbrio.',
  'planet-sign:true_node:7': 'O Nodo Norte em Escorpião é associado à direção de crescimento e aos aprendizados necessários ao desenvolvimento pessoal, com ênfase em intensidade, profundidade e transformação.',
  'planet-sign:true_node:8': 'O Nodo Norte em Sagitário é associado à direção de crescimento e aos aprendizados necessários ao desenvolvimento pessoal, com ênfase em expansão, liberdade e busca de sentido.',
  'planet-sign:true_node:9': 'O Nodo Norte em Capricórnio é associado à direção de crescimento e aos aprendizados necessários ao desenvolvimento pessoal, com ênfase em disciplina, prudência e ambição de longo prazo.',
  'planet-sign:true_node:10': 'O Nodo Norte em Aquário é associado à direção de crescimento e aos aprendizados necessários ao desenvolvimento pessoal, com ênfase em originalidade, independência e consciência coletiva.',
  'planet-sign:true_node:11': 'O Nodo Norte em Peixes é associado à direção de crescimento e aos aprendizados necessários ao desenvolvimento pessoal, com ênfase em imaginação, empatia e intuição.',
  'planet-house:true_node:1': 'O Nodo Norte na Casa 1 é associado ao desenvolvimento de autonomia, à afirmação da identidade e à coragem de iniciar caminhos próprios.',
  'planet-house:true_node:2': 'O Nodo Norte na Casa 2 é associado ao aprendizado de reconhecer o próprio valor, desenvolver recursos e construir segurança.',
  'planet-house:true_node:3': 'O Nodo Norte na Casa 3 é associado ao desenvolvimento da comunicação, à curiosidade e à aprendizagem com o ambiente próximo.',
  'planet-house:true_node:4': 'O Nodo Norte na Casa 4 é associado ao fortalecimento das raízes emocionais, à construção de pertencimento e ao cuidado com a vida privada.',
  'planet-house:true_node:5': 'O Nodo Norte na Casa 5 é associado ao desenvolvimento da criatividade, à coragem de se expressar e à abertura ao prazer.',
  'planet-house:true_node:6': 'O Nodo Norte na Casa 6 é associado ao aprendizado de organização, serviço, consistência e cuidado com a rotina.',
  'planet-house:true_node:7': 'O Nodo Norte na Casa 7 é associado ao crescimento por meio da cooperação, da escuta e da construção de parcerias.',
  'planet-house:true_node:8': 'O Nodo Norte na Casa 8 é associado ao desenvolvimento da confiança, à intimidade e à capacidade de atravessar transformações.',
  'planet-house:true_node:9': 'O Nodo Norte na Casa 9 é associado à ampliação da visão de mundo, ao estudo, à exploração e à construção de convicções próprias.',
  'planet-house:true_node:10': 'O Nodo Norte na Casa 10 é associado à construção de objetivos profissionais, à responsabilidade pública e à realização de uma vocação.',
  'planet-house:true_node:11': 'O Nodo Norte na Casa 11 é associado à participação em comunidades, à colaboração e à construção de projetos voltados ao futuro.',
  'planet-house:true_node:12': 'O Nodo Norte na Casa 12 é associado ao desenvolvimento de confiança interior, à compaixão e à escuta da vida inconsciente.',
  // Quíron
  'planet-sign:chiron:0': 'Quíron em Áries é associado à elaboração de vulnerabilidades e ao potencial de cura, com ênfase em iniciativa, coragem e independência.',
  'planet-sign:chiron:1': 'Quíron em Touro é associado à elaboração de vulnerabilidades e ao potencial de cura, com ênfase em estabilidade, persistência e valorização do concreto.',
  'planet-sign:chiron:2': 'Quíron em Gêmeos é associado à elaboração de vulnerabilidades e ao potencial de cura, com ênfase em curiosidade, versatilidade e troca de ideias.',
  'planet-sign:chiron:3': 'Quíron em Câncer é associado à elaboração de vulnerabilidades e ao potencial de cura, com ênfase em sensibilidade, proteção e vínculos emocionais.',
  'planet-sign:chiron:4': 'Quíron em Leão é associado à elaboração de vulnerabilidades e ao potencial de cura, com ênfase em criatividade, confiança e necessidade de expressão.',
  'planet-sign:chiron:5': 'Quíron em Virgem é associado à elaboração de vulnerabilidades e ao potencial de cura, com ênfase em análise, precisão e praticidade.',
  'planet-sign:chiron:6': 'Quíron em Libra é associado à elaboração de vulnerabilidades e ao potencial de cura, com ênfase em cooperação, diplomacia e busca de equilíbrio.',
  'planet-sign:chiron:7': 'Quíron em Escorpião é associado à elaboração de vulnerabilidades e ao potencial de cura, com ênfase em intensidade, profundidade e transformação.',
  'planet-sign:chiron:8': 'Quíron em Sagitário é associado à elaboração de vulnerabilidades e ao potencial de cura, com ênfase em expansão, liberdade e busca de sentido.',
  'planet-sign:chiron:9': 'Quíron em Capricórnio é associado à elaboração de vulnerabilidades e ao potencial de cura, com ênfase em disciplina, prudência e ambição de longo prazo.',
  'planet-sign:chiron:10': 'Quíron em Aquário é associado à elaboração de vulnerabilidades e ao potencial de cura, com ênfase em originalidade, independência e consciência coletiva.',
  'planet-sign:chiron:11': 'Quíron em Peixes é associado à elaboração de vulnerabilidades e ao potencial de cura, com ênfase em imaginação, empatia e intuição.',
  'planet-house:chiron:1': 'Quíron na Casa 1 é associado às sensibilidades ligadas à identidade, à autoimagem e à coragem de se mostrar como se é.',
  'planet-house:chiron:2': 'Quíron na Casa 2 é associado às feridas simbólicas ligadas à autoestima, ao merecimento e à segurança material.',
  'planet-house:chiron:3': 'Quíron na Casa 3 é associado às dificuldades de comunicação, à sensação de não ser compreendido e à cura pelo aprendizado.',
  'planet-house:chiron:4': 'Quíron na Casa 4 é associado às vulnerabilidades familiares, às raízes emocionais e à construção de um sentimento interno de acolhimento.',
  'planet-house:chiron:5': 'Quíron na Casa 5 é associado às sensibilidades ligadas à criatividade, ao romance e à liberdade de se expressar.',
  'planet-house:chiron:6': 'Quíron na Casa 6 é associado às vulnerabilidades associadas à rotina, à utilidade pessoal e à busca de perfeição no trabalho.',
  'planet-house:chiron:7': 'Quíron na Casa 7 é associado às feridas relacionais, à reciprocidade e ao aprendizado de estabelecer vínculos mais saudáveis.',
  'planet-house:chiron:8': 'Quíron na Casa 8 é associado às vulnerabilidades na intimidade, à confiança e à elaboração de experiências de perda ou transformação.',
  'planet-house:chiron:9': 'Quíron na Casa 9 é associado a questionamentos sobre crenças, ao aprendizado por experiências difíceis e à construção de sabedoria.',
  'planet-house:chiron:10': 'Quíron na Casa 10 é associado às inseguranças profissionais, ao reconhecimento público e à transformação de dificuldades em competência.',
  'planet-house:chiron:11': 'Quíron na Casa 11 é associado às experiências de exclusão em grupos, ao sentimento de pertencimento e à capacidade de apoiar comunidades.',
  'planet-house:chiron:12': 'Quíron na Casa 12 é associado a dores difíceis de nomear, à compaixão por si e ao potencial de cura por meio da introspecção.',
  // Lilith
  'planet-sign:mean_lilith:0': 'Lilith em Áries é associada à autonomia instintiva, aos desejos não convencionais e ao confronto com tabus, com ênfase em iniciativa, coragem e independência.',
  'planet-sign:mean_lilith:1': 'Lilith em Touro é associada à autonomia instintiva, aos desejos não convencionais e ao confronto com tabus, com ênfase em estabilidade, persistência e valorização do concreto.',
  'planet-sign:mean_lilith:2': 'Lilith em Gêmeos é associada à autonomia instintiva, aos desejos não convencionais e ao confronto com tabus, com ênfase em curiosidade, versatilidade e troca de ideias.',
  'planet-sign:mean_lilith:3': 'Lilith em Câncer é associada à autonomia instintiva, aos desejos não convencionais e ao confronto com tabus, com ênfase em sensibilidade, proteção e vínculos emocionais.',
  'planet-sign:mean_lilith:4': 'Lilith em Leão é associada à autonomia instintiva, aos desejos não convencionais e ao confronto com tabus, com ênfase em criatividade, confiança e necessidade de expressão.',
  'planet-sign:mean_lilith:5': 'Lilith em Virgem é associada à autonomia instintiva, aos desejos não convencionais e ao confronto com tabus, com ênfase em análise, precisão e praticidade.',
  'planet-sign:mean_lilith:6': 'Lilith em Libra é associada à autonomia instintiva, aos desejos não convencionais e ao confronto com tabus, com ênfase em cooperação, diplomacia e busca de equilíbrio.',
  'planet-sign:mean_lilith:7': 'Lilith em Escorpião é associada à autonomia instintiva, aos desejos não convencionais e ao confronto com tabus, com ênfase em intensidade, profundidade e transformação.',
  'planet-sign:mean_lilith:8': 'Lilith em Sagitário é associada à autonomia instintiva, aos desejos não convencionais e ao confronto com tabus, com ênfase em expansão, liberdade e busca de sentido.',
  'planet-sign:mean_lilith:9': 'Lilith em Capricórnio é associada à autonomia instintiva, aos desejos não convencionais e ao confronto com tabus, com ênfase em disciplina, prudência e ambição de longo prazo.',
  'planet-sign:mean_lilith:10': 'Lilith em Aquário é associada à autonomia instintiva, aos desejos não convencionais e ao confronto com tabus, com ênfase em originalidade, independência e consciência coletiva.',
  'planet-sign:mean_lilith:11': 'Lilith em Peixes é associada à autonomia instintiva, aos desejos não convencionais e ao confronto com tabus, com ênfase em imaginação, empatia e intuição.',
  'planet-house:mean_lilith:1': 'Lilith na Casa 1 é associada à afirmação de uma identidade autêntica, à recusa de papéis impostos e à expressão de desejos pessoais.',
  'planet-house:mean_lilith:2': 'Lilith na Casa 2 é associada à autonomia nos valores, à relação com o merecimento e à recusa de dependência material.',
  'planet-house:mean_lilith:3': 'Lilith na Casa 3 é associada à expressão de opiniões não convencionais, à fala sem filtros e ao questionamento de ideias aceitas.',
  'planet-house:mean_lilith:4': 'Lilith na Casa 4 é associada à autonomia na vida privada, a temas familiares silenciados e à rejeição de expectativas domésticas impostas.',
  'planet-house:mean_lilith:5': 'Lilith na Casa 5 é associada à expressão livre do desejo, à criatividade sem censura e à recusa de padrões românticos convencionais.',
  'planet-house:mean_lilith:6': 'Lilith na Casa 6 é associada à resistência a rotinas opressivas, à autonomia no trabalho e ao questionamento de obrigações desiguais.',
  'planet-house:mean_lilith:7': 'Lilith na Casa 7 é associada à tensão entre autonomia e compromisso, à expressão franca dos desejos e ao questionamento de papéis relacionais.',
  'planet-house:mean_lilith:8': 'Lilith na Casa 8 é associada a desejos intensos, a temas considerados tabu e à busca de autonomia na intimidade.',
  'planet-house:mean_lilith:9': 'Lilith na Casa 9 é associada ao questionamento de dogmas, à liberdade de pensamento e à rejeição de verdades impostas.',
  'planet-house:mean_lilith:10': 'Lilith na Casa 10 é associada à recusa de expectativas sociais restritivas, à ambição autêntica e ao questionamento de hierarquias.',
  'planet-house:mean_lilith:11': 'Lilith na Casa 11 é associada à independência dentro dos grupos, à contestação de normas sociais e à busca de comunidades autênticas.',
  'planet-house:mean_lilith:12': 'Lilith na Casa 12 é associada a desejos reprimidos, a conteúdos inconscientes e à necessidade de reconhecer partes rejeitadas de si.',

  //RETROGRADOS

  'retrograde:sun': 'O Sol não apresenta movimento retrógrado na astrologia geocêntrica; por isso, essa condição não se aplica ao Sol.',
  'retrograde:moon': 'A Lua não apresenta movimento retrógrado na astrologia geocêntrica; por isso, essa condição não se aplica à Lua.',
  'retrograde:mercury': 'Mercúrio retrógrado é associado à revisão da comunicação, do raciocínio e dos processos de aprendizagem. Pode simbolizar uma tendência a refletir antes de expressar ideias, reconsiderar decisões e revisar planos, mensagens e informações.',
  'retrograde:venus': 'Vênus retrógrada é associada à reavaliação dos relacionamentos, dos valores pessoais e da maneira de expressar afeto. Pode simbolizar uma reflexão mais interna sobre vínculos, autoestima, prazer, estética e prioridades financeiras.',
  'retrograde:mars': 'Marte retrógrado é associado à revisão da iniciativa, dos desejos e da forma de lidar com conflitos. Pode simbolizar uma energia de ação mais internalizada, que pede reflexão sobre motivações, assertividade, raiva e modo de perseguir objetivos.',
  'retrograde:jupiter': 'Júpiter retrógrado é associado à revisão das crenças, dos princípios e da busca por crescimento. Pode simbolizar um período de reflexão sobre o significado da expansão, do conhecimento, da fé e das oportunidades, com maior necessidade de encontrar convicções próprias.',
  'retrograde:saturn': 'Saturno retrógrado é associado à reavaliação de responsabilidades, limites e estruturas pessoais. Pode simbolizar uma revisão interna das regras que a pessoa segue, dos compromissos assumidos e da relação com autoridade, disciplina e amadurecimento.',
  'retrograde:uranus': 'Urano retrógrado é associado à revisão interna da liberdade, da individualidade e da necessidade de mudança. Pode simbolizar questionamentos sobre convenções e padrões estabelecidos, com transformações que começam na maneira de pensar antes de se manifestarem externamente.',
  'retrograde:neptune': 'Netuno retrógrado é associado à reavaliação de ideais, sonhos e percepções intuitivas. Pode simbolizar um processo de olhar para dentro para distinguir inspiração de idealização e reconsiderar crenças espirituais, limites emocionais e expectativas.',
  'retrograde:pluto': 'Plutão retrógrado é associado à transformação interior e à revisão de questões ligadas a poder, controle e padrões profundos. Pode simbolizar um processo de reconhecer motivações ocultas, confrontar hábitos arraigados e reconsiderar como lidar com mudanças intensas.',
  'retrograde:true_node': 'O Nodo Norte é um ponto matemático da órbita lunar, e seu movimento retrógrado é comum, não uma condição excepcional como nos planetas. Na astrologia, ele é associado à direção de desenvolvimento; sua interpretação costuma enfatizar o caminho de crescimento, os aprendizados e as experiências que ampliam a consciência.',
  'retrograde:chiron': 'Quíron retrógrado é associado à reflexão interior sobre vulnerabilidades, feridas simbólicas e processos de aprendizado e reparação. Pode simbolizar a necessidade de compreender experiências sensíveis com mais profundidade e transformar a própria relação com elas antes de compartilhar esse aprendizado.',
  'retrograde:mean_lilith': 'Lilith média é um ponto matemático relacionado à órbita lunar, e seu movimento retrógrado faz parte do comportamento calculado desse ponto. Na interpretação astrológica, Lilith é associada à autonomia, aos desejos recusados e às partes da identidade que desafiam expectativas; essa condição pode ser lida simbolicamente como uma revisão interna desses temas.',

  //CASA 1
    'house-sign:1:0': 'A Casa 1 em Áries é associada a uma personalidade direta, dinâmica, independente e orientada à iniciativa.',
    'house-sign:1:1': 'A Casa 1 em Touro é associada a uma maneira de se apresentar estável, paciente, prática e determinada.',
    'house-sign:1:2': 'A Casa 1 em Gêmeos é associada a uma personalidade curiosa, comunicativa, versátil e intelectualmente ativa.',
    'house-sign:1:3': 'A Casa 1 em Câncer é associada a uma maneira sensível, acolhedora, intuitiva e protetora de se apresentar.',
    'house-sign:1:4': 'A Casa 1 em Leão é associada a uma personalidade expressiva, confiante, generosa e naturalmente inclinada a se destacar.',
    'house-sign:1:5': 'A Casa 1 em Virgem é associada a uma maneira discreta, observadora, analítica e cuidadosa de se apresentar.',
    'house-sign:1:6': 'A Casa 1 em Libra é associada a uma personalidade diplomática, sociável, charmosa e atenta à harmonia nas relações.',
    'house-sign:1:7': 'A Casa 1 em Escorpião é associada a uma presença intensa, reservada, determinada e marcada pela profundidade emocional.',
    'house-sign:1:8': 'A Casa 1 em Sagitário é associada a uma personalidade espontânea, otimista, aventureira e orientada à liberdade.',
    'house-sign:1:9': 'A Casa 1 em Capricórnio é associada à maneira de se apresentar com responsabilidade, estrutura e cautela.',
    'house-sign:1:10': 'A Casa 1 em Aquário é associada a uma personalidade independente, original, inovadora e pouco inclinada a convenções.',
    'house-sign:1:11': 'A Casa 1 em Peixes é associada a uma maneira sensível, imaginativa, empática e intuitiva de se apresentar.',
  //CASA 2
    'house-sign:2:0': 'A Casa 2 em Áries é associada à busca de autonomia financeira por meio da iniciativa, da coragem e do empreendedorismo.',
    'house-sign:2:1': 'A Casa 2 em Touro é associada à valorização da estabilidade material, da segurança financeira e dos confortos concretos.',
    'house-sign:2:2': 'A Casa 2 em Gêmeos é associada à diversificação de recursos, à valorização do conhecimento e à habilidade de negociar.',
    'house-sign:2:3': 'A Casa 2 em Câncer é associada à busca de segurança material ligada ao lar, à família e à estabilidade emocional.',
    'house-sign:2:4': 'A Casa 2 em Leão é associada à generosidade com recursos, à valorização da qualidade e ao desejo de prosperidade.',
    'house-sign:2:5': 'A Casa 2 em Virgem é associada à administração cuidadosa dos recursos, ao planejamento financeiro e à valorização da utilidade.',
    'house-sign:2:6': 'A Casa 2 em Libra é associada à valorização da beleza, da harmonia, das parcerias e do equilíbrio nas finanças.',
    'house-sign:2:7': 'A Casa 2 em Escorpião é associada a uma relação intensa com os recursos, marcada pela estratégia, pelo controle e pela transformação.',
    'house-sign:2:8': 'A Casa 2 em Sagitário é associada à busca de prosperidade por meio da expansão, do conhecimento e de novas oportunidades.',
    'house-sign:2:9': 'A Casa 2 em Capricórnio é associada à construção gradual de segurança financeira por meio da disciplina e do planejamento de longo prazo.',
    'house-sign:2:10': 'A Casa 2 em Aquário é associada a valores independentes, soluções financeiras inovadoras e formas pouco convencionais de gerar recursos.',
    'house-sign:2:11': 'A Casa 2 em Peixes é associada a uma relação intuitiva e generosa com os recursos, que pede atenção aos limites financeiros.',
  //CASA 3
    'house-sign:3:0': 'A Casa 3 em Áries é associada a uma comunicação direta, rápida, assertiva e inclinada a defender opiniões com entusiasmo.',
    'house-sign:3:1': 'A Casa 3 em Touro é associada a uma comunicação ponderada, concreta e persistente, com preferência por aprendizados aplicáveis.',
    'house-sign:3:2': 'A Casa 3 em Gêmeos é associada à curiosidade intelectual, à facilidade de comunicação e ao interesse por assuntos variados.',
    'house-sign:3:3': 'A Casa 3 em Câncer é associada a uma comunicação afetiva, intuitiva e influenciada pelas lembranças e pelos vínculos familiares.',
    'house-sign:3:4': 'A Casa 3 em Leão é associada a uma comunicação expressiva, criativa e confiante, com facilidade para contar histórias e atrair atenção.',
    'house-sign:3:5': 'A Casa 3 em Virgem é associada ao pensamento analítico, à atenção aos detalhes e à comunicação organizada e precisa.',
    'house-sign:3:6': 'A Casa 3 em Libra é associada ao diálogo diplomático, à consideração de diferentes perspectivas e à busca de entendimento.',
    'house-sign:3:7': 'A Casa 3 em Escorpião é associada a uma comunicação investigativa, profunda e reservada, voltada a descobrir o que está oculto.',
    'house-sign:3:8': 'A Casa 3 em Sagitário é associada ao pensamento expansivo, à comunicação franca e ao interesse por conhecimentos e culturas diferentes.',
    'house-sign:3:9': 'A Casa 3 em Capricórnio é associada a uma comunicação cautelosa, objetiva e estruturada, com preferência por informações consistentes.',
    'house-sign:3:10': 'A Casa 3 em Aquário é associada a ideias originais, perspectivas inovadoras e uma comunicação independente das convenções.',
    'house-sign:3:11': 'A Casa 3 em Peixes é associada à comunicação imaginativa, empática e intuitiva, com sensibilidade às nuances emocionais.',
  //CASA 4
    'house-sign:4:0': 'A Casa 4 em Áries é associada a uma vida doméstica dinâmica, à necessidade de autonomia no lar e à iniciativa familiar.',
    'house-sign:4:1': 'A Casa 4 em Touro é associada à busca de estabilidade doméstica, conforto material e segurança nas raízes familiares.',
    'house-sign:4:2': 'A Casa 4 em Gêmeos é associada a um ambiente familiar comunicativo, versátil e marcado pela troca de ideias.',
    'house-sign:4:3': 'A Casa 4 em Câncer é associada ao forte vínculo emocional com o lar, às memórias familiares e à necessidade de acolhimento.',
    'house-sign:4:4': 'A Casa 4 em Leão é associada a um lar caloroso e expressivo, com valorização do orgulho familiar, da criatividade e da celebração.',
    'house-sign:4:5': 'A Casa 4 em Virgem é associada à organização doméstica, ao cuidado prático com a família e à busca de um ambiente funcional.',
    'house-sign:4:6': 'A Casa 4 em Libra é associada à harmonia no ambiente doméstico, à convivência equilibrada e à valorização da estética do lar.',
    'house-sign:4:7': 'A Casa 4 em Escorpião é associada a vínculos familiares intensos, à privacidade emocional e a processos profundos de transformação das raízes.',
    'house-sign:4:8': 'A Casa 4 em Sagitário é associada à busca de liberdade no lar, à diversidade de experiências familiares e à expansão dos horizontes domésticos.',
    'house-sign:4:9': 'A Casa 4 em Capricórnio é associada à responsabilidade familiar, à valorização das tradições e à construção de uma base sólida.',
    'house-sign:4:10': 'A Casa 4 em Aquário é associada a estruturas familiares pouco convencionais, à independência doméstica e à abertura a novos modelos de convivência.',
    'house-sign:4:11': 'A Casa 4 em Peixes é associada a um ambiente doméstico sensível, imaginativo e acolhedor, com forte necessidade de conexão emocional.',
  //CASA 5
    'house-sign:5:0': 'A Casa 5 em Áries é associada à expressão criativa espontânea, aos romances intensos e à busca de prazer por meio da iniciativa.',
    'house-sign:5:1': 'A Casa 5 em Touro é associada a prazeres sensoriais, criatividade prática e relacionamentos amorosos que valorizam estabilidade e constância.',
    'house-sign:5:2': 'A Casa 5 em Gêmeos é associada à criatividade intelectual, ao flerte comunicativo e à busca de diversão por meio da variedade.',
    'house-sign:5:3': 'A Casa 5 em Câncer é associada à expressão criativa afetiva, ao romantismo acolhedor e à valorização dos vínculos emocionais.',
    'house-sign:5:4': 'A Casa 5 em Leão é associada à expressão artística, à paixão pelo romance e ao prazer de compartilhar talentos e receber reconhecimento.',
    'house-sign:5:5': 'A Casa 5 em Virgem é associada à criatividade minuciosa, ao aperfeiçoamento de habilidades e à demonstração de afeto por meio de cuidados.',
    'house-sign:5:6': 'A Casa 5 em Libra é associada ao prazer estético, ao romantismo, às atividades artísticas e à busca de reciprocidade nos relacionamentos.',
    'house-sign:5:7': 'A Casa 5 em Escorpião é associada à criatividade intensa, à paixão profunda e a experiências românticas que despertam transformações emocionais.',
    'house-sign:5:8': 'A Casa 5 em Sagitário é associada à criatividade aventureira, aos romances espontâneos e à busca de prazer por meio de novas experiências.',
    'house-sign:5:9': 'A Casa 5 em Capricórnio é associada à expressão criativa disciplinada, ao romantismo cauteloso e à valorização de projetos de longo prazo.',
    'house-sign:5:10': 'A Casa 5 em Aquário é associada à criatividade original, aos romances pouco convencionais e à busca de liberdade na autoexpressão.',
    'house-sign:5:11': 'A Casa 5 em Peixes é associada à imaginação artística, ao romantismo idealista e à expressão afetiva por meio da sensibilidade.',
  //CASA 6
    'house-sign:6:0': 'A Casa 6 em Áries é associada a uma rotina dinâmica, à iniciativa no trabalho e à preferência por tarefas que exigem ação.',
    'house-sign:6:1': 'A Casa 6 em Touro é associada a hábitos constantes, à persistência no trabalho e à preferência por ambientes profissionais estáveis.',
    'house-sign:6:2': 'A Casa 6 em Gêmeos é associada a uma rotina variada, à versatilidade profissional e ao interesse por tarefas que envolvem comunicação.',
    'house-sign:6:3': 'A Casa 6 em Câncer é associada ao cuidado nas atividades diárias, à necessidade de acolhimento no trabalho e à importância do bem-estar emocional.',
    'house-sign:6:4': 'A Casa 6 em Leão é associada ao orgulho pelo trabalho realizado, à criatividade nas tarefas e ao desejo de contribuir de maneira reconhecida.',
    'house-sign:6:5': 'A Casa 6 em Virgem é associada à organização da rotina, à atenção aos detalhes e ao aperfeiçoamento contínuo dos métodos de trabalho.',
    'house-sign:6:6': 'A Casa 6 em Libra é associada à busca de equilíbrio na rotina, à cooperação profissional e à valorização de ambientes de trabalho harmoniosos.',
    'house-sign:6:7': 'A Casa 6 em Escorpião é associada à dedicação intensa às tarefas, à investigação de problemas e à capacidade de transformar métodos de trabalho.',
    'house-sign:6:8': 'A Casa 6 em Sagitário é associada à necessidade de variedade na rotina, ao entusiasmo profissional e à busca de aprendizado nas tarefas diárias.',
    'house-sign:6:9': 'A Casa 6 em Capricórnio é associada à disciplina cotidiana, à responsabilidade profissional e à construção consistente de resultados.',
    'house-sign:6:10': 'A Casa 6 em Aquário é associada a rotinas flexíveis, à inovação nos processos de trabalho e à preferência por métodos independentes.',
    'house-sign:6:11': 'A Casa 6 em Peixes é associada à sensibilidade no ambiente profissional, à disposição para ajudar e à necessidade de limites claros na rotina.',
  //CASA 7
    'house-sign:7:0': 'A Casa 7 em Áries é associada a parcerias dinâmicas, à atração por pessoas independentes e à necessidade de iniciativa nas relações.',
    'house-sign:7:1': 'A Casa 7 em Touro é associada à busca de relacionamentos estáveis, leais e sensoriais, construídos com paciência e confiança.',
    'house-sign:7:2': 'A Casa 7 em Gêmeos é associada à valorização do diálogo, da curiosidade intelectual e da versatilidade nas parcerias.',
    'house-sign:7:3': 'A Casa 7 em Câncer é associada a vínculos afetivos protetores, à necessidade de segurança emocional e ao desejo de construir intimidade.',
    'house-sign:7:4': 'A Casa 7 em Leão é associada a relacionamentos calorosos, leais e expressivos, com valorização da admiração e do reconhecimento mútuos.',
    'house-sign:7:5': 'A Casa 7 em Virgem é associada à busca de parceiros confiáveis, à atenção aos detalhes da convivência e à demonstração prática de cuidado.',
    'house-sign:7:6': 'A Casa 7 em Libra é associada à diplomacia nas parcerias, ao desejo de equilíbrio afetivo e à valorização da reciprocidade.',
    'house-sign:7:7': 'A Casa 7 em Escorpião é associada a relacionamentos intensos, à busca de confiança profunda e à transformação por meio da intimidade.',
    'house-sign:7:8': 'A Casa 7 em Sagitário é associada a parcerias que valorizam liberdade, aventura, honestidade e crescimento intelectual compartilhado.',
    'house-sign:7:9': 'A Casa 7 em Capricórnio é associada a compromissos sérios, à lealdade construída ao longo do tempo e à responsabilidade nas relações.',
    'house-sign:7:10': 'A Casa 7 em Aquário é associada a parcerias que valorizam amizade, autonomia, igualdade e formatos de relacionamento pouco convencionais.',
    'house-sign:7:11': 'A Casa 7 em Peixes é associada a vínculos compassivos, à conexão intuitiva e à busca de compreensão emocional profunda nas parcerias.',
  //CASA 8
    'house-sign:8:0': 'A Casa 8 em Áries é associada a uma abordagem direta das crises, à iniciativa diante das transformações e à intensidade na intimidade.',
    'house-sign:8:1': 'A Casa 8 em Touro é associada à busca de estabilidade nos recursos compartilhados, à confiança na intimidade e à resistência a mudanças profundas.',
    'house-sign:8:2': 'A Casa 8 em Gêmeos é associada à investigação intelectual de assuntos complexos, ao diálogo sobre recursos compartilhados e à curiosidade pela psicologia.',
    'house-sign:8:3': 'A Casa 8 em Câncer é associada à profunda ligação emocional na intimidade, à proteção dos recursos familiares e à transformação por meio dos sentimentos.',
    'house-sign:8:4': 'A Casa 8 em Leão é associada à expressão intensa da intimidade, à generosidade nos recursos compartilhados e ao desejo de preservar a dignidade nas crises.',
    'house-sign:8:5': 'A Casa 8 em Virgem é associada à análise cuidadosa das finanças compartilhadas, à busca de compreensão das crises e à transformação por meio do discernimento.',
    'house-sign:8:6': 'A Casa 8 em Libra é associada à busca de justiça na divisão de recursos, ao equilíbrio na intimidade e à transformação por meio das parcerias.',
    'house-sign:8:7': 'A Casa 8 em Escorpião é associada à profundidade emocional, à investigação de temas ocultos e a intensos processos de renovação e transformação.',
    'house-sign:8:8': 'A Casa 8 em Sagitário é associada à busca de significado nas transformações, à abertura para temas profundos e à expansão por meio de experiências marcantes.',
    'house-sign:8:9': 'A Casa 8 em Capricórnio é associada à gestão responsável de recursos compartilhados, ao controle nas situações delicadas e à transformação gradual.',
    'house-sign:8:10': 'A Casa 8 em Aquário é associada a abordagens originais da intimidade, a acordos financeiros pouco convencionais e à transformação de padrões antigos.',
    'house-sign:8:11': 'A Casa 8 em Peixes é associada à sensibilidade na intimidade, à empatia diante das crises e à transformação por meio da compreensão emocional.',
  //CASA 9
    'house-sign:9:0': 'A Casa 9 em Áries é associada à exploração independente de novas ideias, à defesa direta das próprias crenças e à busca de aventuras.',
    'house-sign:9:1': 'A Casa 9 em Touro é associada à construção gradual de convicções, à busca de conhecimentos concretos e à preferência por experiências enriquecedoras e estáveis.',
    'house-sign:9:2': 'A Casa 9 em Gêmeos é associada à curiosidade por diferentes culturas, ao interesse por estudos variados e à revisão constante das próprias ideias.',
    'house-sign:9:3': 'A Casa 9 em Câncer é associada à busca de sentido nas raízes familiares, à ligação emocional com as crenças e ao interesse pela história e pela cultura.',
    'house-sign:9:4': 'A Casa 9 em Leão é associada a convicções expressivas, ao desejo de compartilhar conhecimentos e à busca de reconhecimento por ideias e experiências.',
    'house-sign:9:5': 'A Casa 9 em Virgem é associada à análise crítica de crenças, ao estudo metódico e à busca de conhecimento que possa ser aplicado na prática.',
    'house-sign:9:6': 'A Casa 9 em Libra é associada à busca de justiça e equilíbrio nas crenças, ao diálogo filosófico e ao interesse por culturas e perspectivas diferentes.',
    'house-sign:9:7': 'A Casa 9 em Escorpião é associada à investigação profunda de crenças, ao interesse por mistérios e à transformação de convicções ao longo da vida.',
    'house-sign:9:8': 'A Casa 9 em Sagitário é associada à expansão intelectual, ao interesse por filosofia e culturas estrangeiras e à busca de liberdade por meio do conhecimento.',
    'house-sign:9:9': 'A Casa 9 em Capricórnio é associada ao estudo disciplinado, à construção de convicções estruturadas e à busca de objetivos acadêmicos de longo prazo.',
    'house-sign:9:10': 'A Casa 9 em Aquário é associada a ideias independentes, ao questionamento de sistemas tradicionais de crenças e ao interesse por conhecimentos inovadores.',
    'house-sign:9:11': 'A Casa 9 em Peixes é associada à busca espiritual, à imaginação filosófica e à abertura intuitiva para diferentes tradições e visões de mundo.',
  //CASA 10
    'house-sign:10:0': 'A Casa 10 em Áries é associada à ambição, à liderança, à iniciativa profissional e à busca de autonomia na carreira.',
    'house-sign:10:1': 'A Casa 10 em Touro é associada à construção gradual de uma carreira estável, à persistência profissional e à valorização de resultados concretos.',
    'house-sign:10:2': 'A Casa 10 em Gêmeos é associada à versatilidade profissional, à comunicação pública e à possibilidade de desenvolver diferentes interesses na carreira.',
    'house-sign:10:3': 'A Casa 10 em Câncer é associada a uma reputação acolhedora, à valorização de vínculos no ambiente profissional e a uma carreira ligada ao cuidado.',
    'house-sign:10:4': 'A Casa 10 em Leão é associada à liderança expressiva, à criatividade profissional e ao desejo de reconhecimento público pelas próprias realizações.',
    'house-sign:10:5': 'A Casa 10 em Virgem é associada à competência técnica, à atenção aos detalhes e à construção de uma reputação baseada na qualidade do trabalho.',
    'house-sign:10:6': 'A Casa 10 em Libra é associada à diplomacia profissional, à valorização de parcerias e à construção de uma imagem pública equilibrada e elegante.',
    'house-sign:10:7': 'A Casa 10 em Escorpião é associada à ambição estratégica, à atuação em contextos complexos e à transformação profunda da trajetória profissional.',
    'house-sign:10:8': 'A Casa 10 em Sagitário é associada à expansão profissional, à busca de liberdade na carreira e ao interesse por atividades ligadas a conhecimento e exploração.',
    'house-sign:10:9': 'A Casa 10 em Capricórnio é associada à ambição disciplinada, à responsabilidade, à perseverança e à construção de autoridade ao longo do tempo.',
    'house-sign:10:10': 'A Casa 10 em Aquário é associada à inovação profissional, à independência de atuação e à busca de reconhecimento por contribuições originais.',
    'house-sign:10:11': 'A Casa 10 em Peixes é associada à sensibilidade na vocação, à imaginação profissional e à busca de uma carreira alinhada a valores humanitários.',
  //CASA 11
    'house-sign:11:0': 'A Casa 11 em Áries é associada à iniciativa nos grupos, a amizades dinâmicas e à liderança de projetos coletivos.',
    'house-sign:11:1': 'A Casa 11 em Touro é associada a amizades duradouras, à lealdade nos grupos e à construção paciente de projetos futuros.',
    'house-sign:11:2': 'A Casa 11 em Gêmeos é associada a redes sociais diversificadas, à troca de ideias entre amigos e à multiplicidade de interesses coletivos.',
    'house-sign:11:3': 'A Casa 11 em Câncer é associada a amizades acolhedoras, à sensação de pertencimento aos grupos e à formação de vínculos afetivos com comunidades.',
    'house-sign:11:4': 'A Casa 11 em Leão é associada à generosidade nas amizades, à participação expressiva em grupos e à realização de projetos criativos compartilhados.',
    'house-sign:11:5': 'A Casa 11 em Virgem é associada a amizades prestativas, à organização de projetos coletivos e à contribuição prática para objetivos em comum.',
    'house-sign:11:6': 'A Casa 11 em Libra é associada à cooperação social, à construção de alianças equilibradas e à busca de harmonia nos grupos e nas amizades.',
    'house-sign:11:7': 'A Casa 11 em Escorpião é associada a amizades profundas, à lealdade seletiva e à participação intensa em grupos com objetivos compartilhados.',
    'house-sign:11:8': 'A Casa 11 em Sagitário é associada a amizades aventureiras, à diversidade de comunidades e à realização de projetos guiados por ideais expansivos.',
    'house-sign:11:9': 'A Casa 11 em Capricórnio é associada a redes de contato seletivas, a objetivos coletivos estruturados e à realização paciente de aspirações.',
    'house-sign:11:10': 'A Casa 11 em Aquário é associada a grupos inovadores, a amizades independentes e ao envolvimento com causas coletivas e mudanças sociais.',
    'house-sign:11:11': 'A Casa 11 em Peixes é associada a amizades compassivas, à solidariedade nos grupos e a projetos coletivos inspirados pela imaginação e pela empatia.',
  //CASA 12
    'house-sign:12:0': 'A Casa 12 em Áries é associada a impulsos interiores intensos, à necessidade de reconhecer conflitos internos e à busca de coragem no recolhimento.',
    'house-sign:12:1': 'A Casa 12 em Touro é associada à busca de paz interior por meio da estabilidade, do contato com a natureza e de experiências sensoriais tranquilizadoras.',
    'house-sign:12:2': 'A Casa 12 em Gêmeos é associada a uma vida mental interior ativa, à elaboração silenciosa de ideias e à necessidade de compreender pensamentos dispersos.',
    'house-sign:12:3': 'A Casa 12 em Câncer é associada a emoções profundas e reservadas, a memórias familiares marcantes e à necessidade de acolhimento interior.',
    'house-sign:12:4': 'A Casa 12 em Leão é associada a uma criatividade interior intensa, ao desejo reservado de reconhecimento e à descoberta da própria expressão longe dos holofotes.',
    'house-sign:12:5': 'A Casa 12 em Virgem é associada à análise introspectiva, à atenção aos padrões inconscientes e à necessidade de acolher imperfeições pessoais.',
    'house-sign:12:6': 'A Casa 12 em Libra é associada à busca interior por harmonia, à reflexão sobre relacionamentos passados e à necessidade de equilíbrio na solitude.',
    'house-sign:12:7': 'A Casa 12 em Escorpião é associada à exploração de conteúdos inconscientes profundos, à transformação interior e ao interesse por mistérios psicológicos.',
    'house-sign:12:8': 'A Casa 12 em Sagitário é associada à busca reservada de sentido, à reflexão filosófica interior e à necessidade de liberdade espiritual.',
    'house-sign:12:9': 'A Casa 12 em Capricórnio é associada ao processamento reservado de responsabilidades, à disciplina interior e à necessidade de reconhecer limites pessoais.',
    'house-sign:12:10': 'A Casa 12 em Aquário é associada a pensamentos independentes e pouco convencionais, à reflexão solitária sobre a sociedade e à imaginação de novas possibilidades.',
    'house-sign:12:11': 'A Casa 12 em Peixes é associada à sensibilidade inconsciente, à imaginação, à compaixão e à busca de conexão espiritual por meio do recolhimento.',
  //ASPECTOS
  'aspect-type:0':
  'A conjunção é um aspecto de 0 graus, tradicionalmente interpretado como uma união entre dois pontos do mapa.',
  'aspect-type:30':
    'O semissextil é um aspecto de 30 graus, tradicionalmente interpretado como uma relação de ajuste entre dois pontos do mapa.',

  'aspect-type:45':
    'A semiquadratura é um aspecto de 45 graus, tradicionalmente interpretado como uma relação de tensão entre dois pontos do mapa.',

  'aspect-type:60':
    'O sextil é um aspecto de 60 graus, tradicionalmente interpretado como uma relação harmoniosa de oportunidades entre dois pontos do mapa.',

  'aspect-type:72':
    'O quintil é um aspecto de 72 graus, tradicionalmente interpretado como uma relação de criatividade e talento entre dois pontos do mapa.',

  'aspect-type:90':
    'A quadratura é um aspecto de 90 graus, tradicionalmente interpretado como uma relação de tensão e desafios entre dois pontos do mapa.',

  'aspect-type:120':
    'O trígono é um aspecto de 120 graus, tradicionalmente interpretado como uma relação harmoniosa entre dois pontos do mapa.',

  'aspect-type:135':
    'A sesquiquadratura é um aspecto de 135 graus, tradicionalmente interpretado como uma relação de tensão e conflitos entre dois pontos do mapa.',

  'aspect-type:144':
    'O biquintil é um aspecto de 144 graus, tradicionalmente interpretado como uma relação de criatividade e expressão de talentos entre dois pontos do mapa.',

  'aspect-type:150':
    'O quincúncio é um aspecto de 150 graus, tradicionalmente interpretado como uma relação de adaptação e ajustes entre dois pontos do mapa.',

  'aspect-type:180':
    'A oposição é um aspecto de 180 graus, tradicionalmente interpretado como uma relação de polaridade e tensão entre dois pontos do mapa.',
};

// Textos-base temporários.
// Substitua ou complemente estes textos com o conteúdo
// revisado que será apresentado no AstralApp.

function getSign(signNum: number): string {
  return SIGNS[signNum] ?? 'Signo desconhecido';
}

function getPointName(key: string): string {
  return POINT_NAMES[key] ?? key;
}

function getAspectName(angle: number): string {
  return ASPECT_NAMES[angle] ?? `Aspecto de ${angle}°`;
}

function getPosition(absPos: number) {
  // Normaliza a longitude para o intervalo de 0° a 360°.
  const normalized = ((absPos % 360) + 360) % 360;

  let totalSeconds = Math.round(
    (normalized % 30) * 3600
  );

  // Trata arredondamentos que ultrapassam 30°.
  totalSeconds %= 30 * 3600;

  const degrees = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return `${degrees}°${String(minutes).padStart(2, '0')}′${String(
    seconds
  ).padStart(2, '0')}″`;
}

function makeSection(
  key: string,
  title: string
): AstrologySection | null {
  const content = EXPLANATIONS[key];

  if (!content) return null;

  return { key, title, content };
}

// Constrói a explicação de um planeta.
export function explainPlanet(
  data: AstrologyData,
  planetKey: string
): AstrologyExplanationData | null {
  const point = data.astrologicalPoints[planetKey];

  if (!point) return null;

  const planet = getPointName(planetKey);
  const sign = getSign(point.sign_num);
  const house = point.house;

  const sections = [
  makeSection(
    `planet-sign:${planetKey}:${point.sign_num}`,
    `${planet} em ${sign}`
  ),
];

if (house != null) {
  sections.push(
    makeSection(
      `planet-house:${planetKey}:${house}`,
      `${planet} na Casa ${house}`
    )
  );
}

if (point.retrograde) {
  sections.push(
    makeSection(
      `retrograde:${planetKey}`,
      `${planet} retrógrado`
    )
  );
}

const validSections = sections.filter(
  (section): section is AstrologySection => section !== null
);

if (validSections.length === 0) {
  return null;
}

// if (sections.some((section) => section === null)) {
//    return null;
// }

  //NO MOMENTO ESTÁ DEIXANDO DESABILITADO SE PELO MENOS UM FOR NULL, PRA DEIXAR NORMAL E DESOCNSIDERAR O NULL BASTA TROCAR PELO VALIDSECTIONS E COMENTAR A LINHA ACIMA, DESCOMENTAR AS ANTERIORES E ABAIXO COMENTAR SECTIONS E DESCOMENTAR A VALID

  return {
    title: `${planet} em ${sign}${
      house != null ? ` · Casa ${house}` : ''
    }`,
    subtitle: `${getPosition(point.abs_pos)}${point.retrograde ? ' · Retrógrado' : ''}`,
    //sections,
    sections: validSections,
  };
}

// Constrói a explicação de uma casa.
export function explainHouse(
  data: AstrologyData,
  houseNumber: number
): AstrologyExplanationData | null {
  const house = data.houses[String(houseNumber)];

  if (!house) return null;

  const sign = getSign(house.sign_num);

  const section = makeSection(
    `house-sign:${houseNumber}:${house.sign_num}`,
    `Casa ${houseNumber} em ${sign}`
  );

  // Sem texto cadastrado, a casa não pode abrir o modal.
  if (!section) return null;

  return {
    title: `Casa ${houseNumber} em ${sign}`,
    subtitle: getPosition(house.abs_pos),
    sections: [section],
  };
}

// Constrói a explicação de um aspecto.
// pointOrder deve corresponder à ordem numérica p1/p2
// usada pelo cálculo dos aspectos no backend.
export function explainAspect(
  data: AstrologyData,
  aspect: AspectData
): AstrologyExplanationData | null {

  // p1 e p2 são IDs dos pontos, não índices de arrays.
  const point1 = ASTROLOGICAL_POINTS_MAP[aspect.p1];
  const point2 = ASTROLOGICAL_POINTS_MAP[aspect.p2];

  const p1Key = point1?.key;
  const p2Key = point2?.key;

  if (
    !p1Key ||
    !p2Key ||
    !data.astrologicalPoints[p1Key] ||
    !data.astrologicalPoints[p2Key]
  ) {
    return null;
  }

  const name1 = getPointName(p1Key);
  const name2 = getPointName(p2Key);
  const aspectName = getAspectName(aspect.aspect);

  const sections = [
    makeSection(
      `aspect-type:${aspect.aspect}`,
      aspectName
    ),
    makeSection(
      `aspect-pair:${p1Key}:${p2Key}:${aspect.aspect}`,
      `${name1} ${aspectName.toLowerCase()} ${name2}`
    ),
  ].filter(
    (section): section is AstrologySection => section !== null
  );

  if (sections.length === 0) {
    return null;
  }

  return {
    title: `${aspectName}: ${name1} e ${name2}`,
    subtitle: `Orbe ${aspect.orbit.toFixed(2)}° · ${
      aspect.aspect_movement === 'Applying'
        ? 'Aplicativo'
        : aspect.aspect_movement === 'Separating'
          ? 'Separativo'
          : aspect.aspect_movement
    }`,
    sections,
  };
}

