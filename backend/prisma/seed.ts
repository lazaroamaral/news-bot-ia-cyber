// Prisma Seed - Popular banco com fontes padrão
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DEFAULT_SOURCES = [
  // === Fontes de IA (Globais) ===
  {
    name: 'The Verge - AI',
    url: 'https://www.theverge.com/ai-artificial-intelligence/rss/index.xml',
    type: 'RSS',
    category: 'IA',
  },
  {
    name: 'Ars Technica - AI',
    url: 'https://feeds.arstechnica.com/arstechnica/technology-lab',
    type: 'RSS',
    category: 'IA',
  },
  {
    name: 'VentureBeat - AI',
    url: 'https://venturebeat.com/category/ai/feed/',
    type: 'RSS',
    category: 'IA',
  },
  {
    name: 'MIT Technology Review - AI',
    url: 'https://www.technologyreview.com/topic/artificial-intelligence/feed/',
    type: 'RSS',
    category: 'IA',
  },
  {
    name: 'Hugging Face Blog',
    url: 'https://huggingface.co/blog/feed.xml',
    type: 'RSS',
    category: 'IA',
  },
  {
    name: 'OpenAI Blog',
    url: 'https://openai.com/blog/rss/',
    type: 'RSS',
    category: 'IA',
  },
  {
    name: 'Google AI Blog',
    url: 'https://ai.googleblog.com/feeds/posts/default',
    type: 'RSS',
    category: 'IA',
  },
  {
    name: 'Anthropic Blog',
    url: 'https://www.anthropic.com/feed.xml',
    type: 'RSS',
    category: 'IA',
  },
  {
    name: 'Towards Data Science',
    url: 'https://towardsdatascience.com/feed',
    type: 'RSS',
    category: 'IA',
  },
  // Novas fontes IA (alto volume)
  {
    name: 'TechCrunch - AI',
    url: 'https://techcrunch.com/tag/artificial-intelligence/feed/',
    type: 'RSS',
    category: 'IA',
  },
  {
    name: 'The Register - AI',
    url: 'https://www.theregister.com/headlines/ai.rss',
    type: 'RSS',
    category: 'IA',
  },
  {
    name: 'Wired - AI',
    url: 'https://www.wired.com/feed/category/business/artificial-intelligence/latest/rss',
    type: 'RSS',
    category: 'IA',
  },
  {
    name: 'InfoWorld - AI',
    url: 'https://www.infoworld.com/category/artificial-intelligence/rss.xml',
    type: 'RSS',
    category: 'IA',
  },
  {
    name: 'AWS Machine Learning Blog',
    url: 'https://aws.amazon.com/blogs/machine-learning/feed/',
    type: 'RSS',
    category: 'IA',
  },
  {
    name: 'Microsoft AI Blog',
    url: 'https://blogs.microsoft.com/ai/feed/',
    type: 'RSS',
    category: 'IA',
  },

  // === Fontes de IA (Português Brasil) ===
  {
    name: 'Canaltech - IA',
    url: 'https://canaltech.com.br/rss/inteligencia-artificial/',
    type: 'RSS',
    category: 'IA',
  },
  {
    name: 'Tecnoblog - IA',
    url: 'https://tecnoblog.net/feed/tag/inteligencia-artificial/',
    type: 'RSS',
    category: 'IA',
  },
  {
    name: 'Olhar Digital - IA',
    url: 'https://olhardigital.com.br/feed/?tag=inteligencia-artificial',
    type: 'RSS',
    category: 'IA',
  },
  {
    name: 'The Hack - IA',
    url: 'https://thehack.com.br/feed/?tag=inteligencia-artificial',
    type: 'RSS',
    category: 'IA',
  },
  {
    name: 'Gizmodo Brasil - IA',
    url: 'https://gizmodo.uol.com.br/tag/inteligencia-artificial/feed/',
    type: 'RSS',
    category: 'IA',
  },

  // === Fontes de CiberSegurança (Globais) ===
  {
    name: 'Krebs on Security',
    url: 'https://krebsonsecurity.com/feed/',
    type: 'RSS',
    category: 'CYBERSEC',
  },
  {
    name: 'Dark Reading',
    url: 'https://www.darkreading.com/rss.xml',
    type: 'RSS',
    category: 'CYBERSEC',
  },
  {
    name: 'The Hacker News',
    url: 'https://feeds.feedburner.com/TheHackersNews',
    type: 'RSS',
    category: 'CYBERSEC',
  },
  {
    name: 'SecurityWeek',
    url: 'https://www.securityweek.com/feed/',
    type: 'RSS',
    category: 'CYBERSEC',
  },
  {
    name: 'BleepingComputer',
    url: 'https://www.bleepingcomputer.com/feed/',
    type: 'RSS',
    category: 'CYBERSEC',
  },
  {
    name: 'Schneier on Security',
    url: 'https://www.schneier.com/feed/atom/',
    type: 'RSS',
    category: 'CYBERSEC',
  },
  {
    name: 'CISA Alerts',
    url: 'https://www.cisa.gov/uscert/ncas/alerts.xml',
    type: 'RSS',
    category: 'CYBERSEC',
  },
  {
    name: 'NVD - Vulnerabilidades Recentes',
    url: 'https://nvd.nist.gov/feeds/xml/cve/misc/nvd-rss.xml',
    type: 'RSS',
    category: 'CYBERSEC',
  },
  // Novas fontes Cyber (alto volume)
  {
    name: 'The Register - Security',
    url: 'https://www.theregister.com/headlines/security.rss',
    type: 'RSS',
    category: 'CYBERSEC',
  },
  {
    name: 'ZDNet - Security',
    url: 'https://www.zdnet.com/topic/security/rss.xml',
    type: 'RSS',
    category: 'CYBERSEC',
  },
  {
    name: 'InfoSecurity Magazine',
    url: 'https://www.infosecurity-magazine.com/rss/news/',
    type: 'RSS',
    category: 'CYBERSEC',
  },
  {
    name: 'SC Media',
    url: 'https://www.scmagazine.com/home/rss.xml',
    type: 'RSS',
    category: 'CYBERSEC',
  },
  {
    name: 'CSO Online',
    url: 'https://www.csoonline.com/index.rss',
    type: 'RSS',
    category: 'CYBERSEC',
  },

  // === Fontes de CiberSegurança (Português Brasil) ===
  {
    name: 'CISO Advisor',
    url: 'https://cisoadvisor.com.br/feed/',
    type: 'RSS',
    category: 'CYBERSEC',
  },
  {
    name: 'Canaltech - Segurança',
    url: 'https://canaltech.com.br/rss/seguranca/',
    type: 'RSS',
    category: 'CYBERSEC',
  },
  {
    name: 'Tecnoblog - Segurança',
    url: 'https://tecnoblog.net/feed/tag/seguranca/',
    type: 'RSS',
    category: 'CYBERSEC',
  },
  {
    name: 'Olhar Digital - Segurança',
    url: 'https://olhardigital.com.br/feed/?tag=seguranca',
    type: 'RSS',
    category: 'CYBERSEC',
  },

  // === Fontes Híbridas (IA + Cyber) ===
  {
    name: 'Wired - Security',
    url: 'https://www.wired.com/feed/category/security/latest/rss',
    type: 'RSS',
    category: 'BOTH',
  },
  {
    name: 'TechCrunch - Security',
    url: 'https://techcrunch.com/tag/security/feed/',
    type: 'RSS',
    category: 'BOTH',
  },
];

async function main() {
  console.log('🌱 Iniciando seed do banco de dados...');

  // Limpar dados existentes (opcional - descomente se quiser resetar)
  // await prisma.collectionLog.deleteMany();
  // await prisma.article.deleteMany();
  // await prisma.source.deleteMany();

  // Criar fontes
  for (const source of DEFAULT_SOURCES) {
    const existing = await prisma.source.findUnique({ where: { url: source.url } });
    if (!existing) {
      await prisma.source.create({ data: source });
      console.log(`  ✅ Fonte criada: ${source.name}`);
    } else {
      console.log(`  ⏭️  Fonte já existe: ${source.name}`);
    }
  }

  const count = await prisma.source.count();
  console.log(`\n📊 Total de fontes: ${count}`);
  console.log('✅ Seed concluído!');
}

main()
  .catch((e) => {
    console.error('❌ Erro no seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });