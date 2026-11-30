// Filtro de relevância para IA e CiberSegurança

// Palavras-chave de Inteligência Artificial (português e inglês)
const IA_KEYWORDS = {
  high: [
    'inteligência artificial', 'inteligencia artificial', 'ia generativa', 'ia generative',
    'machine learning', 'aprendizado de máquina', 'deep learning', 'aprendizado profundo',
    'redes neurais', 'neural network', 'llm', 'large language model',
    'gpt', 'claude', 'gemini', 'llama', 'mistral', 'chatgpt', 'copilot',
    'transformers', 'hugging face', 'openai', 'anthropic', 'google ai',
    'computer vision', 'visão computacional', 'nlp', 'processamento de linguagem natural',
    'ia', 'ai ', 'artificial intelligence', 'generative ai',
  ],
  medium: [
    'automação', 'automation', 'algoritmo', 'algorithm', 'modelo de linguagem',
    'language model', 'treinamento', 'training', 'fine-tuning', 'fine tuning',
    'inferência', 'inference', 'prompt engineering', 'rag', 'retrieval augmented',
    'vector database', 'banco de vetores', 'embeddings', 'incorporação',
    'agentes de ia', 'ai agents', 'multi-agent', 'multiagente',
  ],
  low: [
    'tecnologia', 'tech', 'inovação', 'innovation', 'futuro', 'future',
    'digital', 'dados', 'data', 'analytics', 'big data',
  ],
};

// Palavras-chave de CiberSegurança (português e inglês)
const CYBER_KEYWORDS = {
  high: [
    'cibersegurança', 'ciberseguranca', 'cybersecurity', 'cyber security',
    'segurança da informação', 'information security', 'infosec',
    'vulnerabilidade', 'vulnerability', 'cve-', 'exploit', 'zero-day', 'zero day',
    'ransomware', 'malware', 'phishing', 'ataque cibernético', 'cyber attack',
    'vazamento de dados', 'data breach', 'data leak', 'credenciais', 'credentials',
    'autenticação', 'authentication', 'mfa', '2fa', 'senha', 'password',
    'firewall', 'ids', 'ips', 'siem', 'soc', 'edr', 'xdr', 'mdr',
    'pentest', 'penetration test', 'teste de invasão', 'red team', 'blue team',
    'apt', 'advanced persistent threat', 'threat intelligence', 'inteligência de ameaças',
    'criptografia', 'cryptography', 'tls', 'ssl', 'certificado', 'certificate',
    'patch', 'atualização de segurança', 'security update', 'hotfix',
  ],
  medium: [
    'hacker', 'hackers', 'ataque', 'attack', 'ameaça', 'threat',
    'risco', 'risk', 'conformidade', 'compliance', 'lgpd', 'gdpr',
    'privacidade', 'privacy', 'dados pessoais', 'personal data',
    'backup', 'recuperação de desastres', 'disaster recovery',
    'gestão de identidade', 'identity management', 'iam', 'pam',
    'segurança em nuvem', 'cloud security', 'devsecops',
    'supply chain', 'cadeia de suprimentos', 'terceiros', 'third party',
  ],
  low: [
    'segurança', 'security', 'proteção', 'protection', 'defesa', 'defense',
    'monitoramento', 'monitoring', 'auditoria', 'audit', 'política', 'policy',
  ],
};

// Palavras-chave de interseção IA + Cyber (muito relevantes)
const IA_CYBER_KEYWORDS = [
  'ia na segurança', 'ai security', 'ai in security', 'ml security',
  'machine learning security', 'adversarial ai', 'adversarial machine learning',
  'ataque adversarial', 'adversarial attack', 'data poisoning', 'envenenamento de dados',
  'model inversion', 'inversão de modelo', 'membership inference', 'inferência de membro',
  'ia ofensiva', 'offensive ai', 'ia defensiva', 'defensive ai',
  'detecção de ameaças ia', 'ai threat detection', 'anomaly detection ia',
  'security copilot', 'copilot segurança', 'genai security', 'generative ai security',
  'llm security', 'segurança llm', 'prompt injection', 'injecção de prompt',
  'jailbreak', 'ai jailbreak', 'llm jailbreak',
];

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\w\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function countMatches(text: string, keywords: string[]): number {
  const normalized = normalizeText(text);
  let count = 0;
  for (const kw of keywords) {
    // Para palavras compostas, busca parcial também funciona
    const regex = new RegExp(kw.replace(/\s+/g, '\\s+').replace(/\./g, '\\.'), 'i');
    if (regex.test(normalized)) count++;
  }
  return count;
}

export interface RelevanceResult {
  score: number; // 0-100
  categories: string[]; // IA, CYBERSEC, BOTH
  tags: string[];
  matchedKeywords: {
    ia: string[];
    cyber: string[];
    iaCyber: string[];
  };
}

export function calculateRelevance(title: string, content: string, summary?: string): RelevanceResult {
  const fullText = `${title} ${summary || ''} ${content}`.slice(0, 10000);

  // Contar matches por categoria e peso
  const iaHigh = countMatches(fullText, IA_KEYWORDS.high);
  const iaMedium = countMatches(fullText, IA_KEYWORDS.medium);
  const iaLow = countMatches(fullText, IA_KEYWORDS.low);

  const cyberHigh = countMatches(fullText, CYBER_KEYWORDS.high);
  const cyberMedium = countMatches(fullText, CYBER_KEYWORDS.medium);
  const cyberLow = countMatches(fullText, CYBER_KEYWORDS.low);

  const iaCyberMatches = countMatches(fullText, IA_CYBER_KEYWORDS);

  // Calcular scores ponderados
  const iaScore = iaHigh * 10 + iaMedium * 5 + iaLow * 1;
  const cyberScore = cyberHigh * 10 + cyberMedium * 5 + cyberLow * 1;
  const iaCyberBonus = iaCyberMatches * 15; // Bonus forte para interseção

  // Score total (max ~100)
  let totalScore = Math.min(100, iaScore + cyberScore + iaCyberBonus);

  // Determinar categorias
  const categories: string[] = [];
  const tags: string[] = [];
  const matchedIa: string[] = [];
  const matchedCyber: string[] = [];
  const matchedIaCyber: string[] = [];

  // Coletar palavras-chave que deram match (para debug/tags)
  const allIaKeywords = [...IA_KEYWORDS.high, ...IA_KEYWORDS.medium, ...IA_KEYWORDS.low];
  const allCyberKeywords = [...CYBER_KEYWORDS.high, ...CYBER_KEYWORDS.medium, ...CYBER_KEYWORDS.low];

  for (const kw of allIaKeywords) {
    if (new RegExp(`\\b${kw.replace(/\s+/g, '\\s+')}\\b`, 'i').test(normalizeText(fullText))) {
      matchedIa.push(kw);
      if (!tags.includes(kw)) tags.push(kw);
    }
  }
  for (const kw of allCyberKeywords) {
    if (new RegExp(`\\b${kw.replace(/\s+/g, '\\s+')}\\b`, 'i').test(normalizeText(fullText))) {
      matchedCyber.push(kw);
      if (!tags.includes(kw)) tags.push(kw);
    }
  }
  for (const kw of IA_CYBER_KEYWORDS) {
    if (new RegExp(`\\b${kw.replace(/\s+/g, '\\s+')}\\b`, 'i').test(normalizeText(fullText))) {
      matchedIaCyber.push(kw);
      if (!tags.includes(kw)) tags.push(kw);
    }
  }

  // Limitar tags
  tags.splice(10);

  if (iaScore > 0 || cyberScore > 0) {
    if (iaScore >= cyberScore * 0.3 && iaScore > 5) categories.push('IA');
    if (cyberScore >= iaScore * 0.3 && cyberScore > 5) categories.push('CYBERSEC');
    if (categories.length === 0) {
      // Se tem score mas não passou no threshold, categoriza pelo maior
      if (iaScore > cyberScore) categories.push('IA');
      else categories.push('CYBERSEC');
    }
    if (categories.length === 2) categories.push('BOTH');
  }

  // Se tem interseção forte, garante BOTH
  if (iaCyberMatches > 0 && !categories.includes('BOTH')) {
    categories.push('BOTH');
  }

  // Fallback: se tem palavras de IA ou Cyber mas score baixo, ainda categoriza
  if (categories.length === 0 && (iaScore > 0 || cyberScore > 0)) {
    if (iaScore >= cyberScore) categories.push('IA');
    else categories.push('CYBERSEC');
  }

  return {
    score: Math.round(totalScore),
    categories,
    tags,
    matchedKeywords: {
      ia: matchedIa,
      cyber: matchedCyber,
      iaCyber: matchedIaCyber,
    },
  };
}

// Filtrar apenas artigos relevantes (score > threshold)
export function isRelevant(result: RelevanceResult, threshold = 5): boolean {
  return result.score >= threshold && result.categories.length > 0;
}