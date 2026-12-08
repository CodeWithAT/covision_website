import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const ROOT = process.cwd();

function readText(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function evalExpression(node) {
  if (!node) return undefined;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return node.text;
  }
  if (ts.isNumericLiteral(node)) {
    return Number(node.text);
  }
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (node.kind === ts.SyntaxKind.NullKeyword) return null;
  if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken && ts.isNumericLiteral(node.operand)) {
    return -Number(node.operand.text);
  }
  if (ts.isTemplateExpression(node)) {
    let text = node.head.text;
    for (const span of node.templateSpans) {
      text += '${...}' + span.literal.text;
    }
    return text;
  }
  if (ts.isArrayLiteralExpression(node)) {
    return node.elements.map((el) => {
      if (ts.isSpreadElement(el)) return `...${el.expression.getText()}`;
      return evalExpression(el);
    });
  }
  if (ts.isObjectLiteralExpression(node)) {
    const obj = {};
    for (const prop of node.properties) {
      if (ts.isPropertyAssignment(prop)) {
        const key = ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name)
          ? prop.name.text
          : prop.name.getText();
        if (ts.isJsxElement(prop.initializer) || ts.isJsxSelfClosingElement(prop.initializer)) {
          obj[key] = prop.initializer.getText();
        } else {
          obj[key] = evalExpression(prop.initializer);
        }
      } else if (ts.isShorthandPropertyAssignment(prop)) {
        obj[prop.name.text] = prop.name.text;
      }
    }
    return obj;
  }
  if (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node)) {
    return evalExpression(node.expression);
  }
  if (ts.isIdentifier(node)) {
    return node.text;
  }
  return node.getText();
}

function extractConstFromFile(relPath, targetNames) {
  const code = readText(relPath);
  const sf = ts.createSourceFile(relPath, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const result = {};
  function visit(node) {
    if (ts.isVariableStatement(node)) {
      for (const decl of node.declarationList.declarations) {
        if (ts.isIdentifier(decl.name) && targetNames.includes(decl.name.text) && decl.initializer) {
          result[decl.name.text] = evalExpression(decl.initializer);
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);
  return result;
}

function extractIndexHtml() {
  const html = readText('index.html');
  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
  const descMatch = html.match(/<meta\s+name="description"\s+content="([\s\S]*?)"\s*\/>/i);
  const ldMatches = [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
  const parsedLd = ldMatches.map((m) => JSON.parse(m[1].trim()));
  return {
    title: titleMatch?.[1]?.trim() || '',
    metaDescription: descMatch?.[1]?.trim() || '',
    jsonLd: parsedLd,
  };
}

const extracted = {
  mockData: extractConstFromFile('src/data/mockData.ts', [
    'COVISION_PHILOSOPHY',
    'IT_SERVICES_DATA',
    'ECOMMERCE_SUITE_DATA',
    'TECHNOLOGY_SPECTRUM',
    'PILLAR_CLIENTS',
    'ABOUT_US_DETAILS',
    'CASE_STUDIES',
    'TESTIMONIALS',
    'FAQ_DATA',
  ]),
  navbar: extractConstFromFile('src/components/Navbar.tsx', ['serviceSubItems', 'navLinks']),
  footer: extractConstFromFile('src/components/Footer.tsx', ['serviceLinks', 'ecosystemLinks', 'navLinks', 'legalModals']),
  heroEditorialLight: extractConstFromFile('src/components/HeroEditorialLight.tsx', ['FEATURED_CLIENTS', 'STATS']),
  heroGlobeBackup: extractConstFromFile('src/components/Hero.tsx', ['FEATURED_CLIENTS']),
  practicePortfolios: extractConstFromFile('src/components/PracticePortfoliosSection.tsx', ['CORE_SOLUTIONS', 'AI_FEATURED_SOLUTION']),
  servicesSection: extractConstFromFile('src/components/ServicesSection.tsx', ['SERVICE_GRID_CARDS', 'SERVICE_SHOWCASES', 'TAB_NAV']),
  saasProducts: extractConstFromFile('src/components/SaaSProductsSection.tsx', ['SAAS_PRODUCTS']),
  industries: extractConstFromFile('src/components/IndustryFootprintSection.tsx', ['INDUSTRIES']),
  techStackMatrix: extractConstFromFile('src/components/TechStackMatrix.tsx', ['DELIVERY_PILLARS', 'ENGAGEMENT_MODELS']),
  pillarClients: extractConstFromFile('src/components/PillarClientsSection.tsx', ['BRAND_PARTNERS_ROW1', 'BRAND_PARTNERS_ROW2', 'STRATEGIC_SPOTLIGHTS']),
  livingTech: extractConstFromFile('src/components/LivingTechnologySection.tsx', ['DEFINING_PILLARS']),
  whyChooseUs: extractConstFromFile('src/components/WhyChooseUsSection.tsx', ['VALUE_PROPS']),
  contactSection: extractConstFromFile('src/components/ContactSection.tsx', ['GLOBAL_CHANNELS']),
  indexHtml: extractIndexHtml(),
};

// Extract /* ... */ commented-out blocks cleanly for archive fidelity
function extractBlockCommentConst(relPath, constName) {
  const src = readText(relPath);
  const startIdx = src.indexOf(`const ${constName}`);
  if (startIdx === -1) return null;
  const sub = src.slice(startIdx);
  const blockEnd = sub.indexOf('*/');
  if (blockEnd === -1) return null;
  const snippet = sub.slice(0, blockEnd);
  const sf = ts.createSourceFile('snippet.tsx', snippet, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let val = null;
  sf.forEachChild((node) => {
    if (ts.isVariableStatement(node)) {
      val = evalExpression(node.declarationList.declarations[0].initializer);
    }
  });
  return val;
}

extracted.pillarClients.STRATEGIC_SPOTLIGHTS = extractBlockCommentConst('src/components/PillarClientsSection.tsx', 'STRATEGIC_SPOTLIGHTS');
extracted.livingTech.DEFINING_PILLARS = extractBlockCommentConst('src/components/LivingTechnologySection.tsx', 'DEFINING_PILLARS');
extracted.aiAutomation = {
  ...extracted.aiAutomation,
  ...extractAllArrayConstsInFile('src/components/AIAutomationSection.tsx', ['genAiCards', 'agentCards', 'capabilities', 'marketingFeatures']),
};
extracted.whyChooseUs = extractAllArrayConstsInFile('src/components/WhyChooseUsSection.tsx', ['reasons', 'VALUE_PROPS']);
extracted.legalModalsData = extractAllArrayConstsInFile('src/components/Footer.tsx', ['legalModals']);
extracted.heroMetricsAndPillars = extractAllArrayConstsInFile('src/components/HeroEditorialLight.tsx', ['STATS', 'ASSURANCES', 'FEATURED_CLIENTS']);

// Extract component-scoped arrays cleanly using TypeScript AST walk
function extractAllArrayConstsInFile(relPath, targetNames) {
  const code = readText(relPath);
  const sf = ts.createSourceFile(relPath, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const result = {};
  function visit(node) {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && targetNames.includes(node.name.text) && node.initializer) {
      result[node.name.text] = evalExpression(node.initializer);
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);
  return result;
}

extracted.footer = {
  ...extracted.footer,
  ...extractAllArrayConstsInFile('src/components/Footer.tsx', ['serviceLinks', 'ecosystemLinks', 'navLinks']),
};
extracted.navbar = {
  ...extracted.navbar,
  ...extractAllArrayConstsInFile('src/components/Navbar.tsx', ['serviceSubItems', 'navLinks']),
};
extracted.testimonialsExtra = extractAllArrayConstsInFile('src/components/TestimonialsAndProof.tsx', ['guarantees']).guarantees;
extracted.heroAssurances = extractAllArrayConstsInFile('src/components/HeroEditorialLight.tsx', ['assurances']);
extracted.aiAutomation = extractAllArrayConstsInFile('src/components/AIAutomationSection.tsx', [
  'GENERATIVE_CARDS',
  'AGENT_CARDS',
  'AGENT_FLOW',
  'CAPABILITIES',
]);
extracted.contactSection = {
  ...extracted.contactSection,
  ...extractAllArrayConstsInFile('src/components/ContactSection.tsx', ['GLOBAL_CHANNELS', 'INQUIRY_OPTIONS', 'TIMELINES']),
};

const outPath = path.join(ROOT, 'poc/migration/output/source-extracted.json');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(extracted, null, 2));

console.log('Extracted counts summary:');
console.log('- mockData.IT_SERVICES_DATA:', extracted.mockData.IT_SERVICES_DATA?.length);
console.log('- mockData.ECOMMERCE_SUITE_DATA:', extracted.mockData.ECOMMERCE_SUITE_DATA?.length);
console.log('- mockData.TECHNOLOGY_SPECTRUM:', {
  languages: extracted.mockData.TECHNOLOGY_SPECTRUM?.languages?.length,
  frameworks: extracted.mockData.TECHNOLOGY_SPECTRUM?.frameworks?.length,
  tools: extracted.mockData.TECHNOLOGY_SPECTRUM?.tools?.length,
});
console.log('- mockData.PILLAR_CLIENTS:', extracted.mockData.PILLAR_CLIENTS?.length);
console.log('- mockData.CASE_STUDIES:', extracted.mockData.CASE_STUDIES?.length);
console.log('- mockData.TESTIMONIALS:', extracted.mockData.TESTIMONIALS?.length);
console.log('- mockData.FAQ_DATA:', extracted.mockData.FAQ_DATA?.length);
console.log('- saasProducts.SAAS_PRODUCTS:', extracted.saasProducts.SAAS_PRODUCTS?.length);
console.log('- industries.INDUSTRIES:', extracted.industries.INDUSTRIES?.length);
console.log('- practicePortfolios.CORE_SOLUTIONS:', extracted.practicePortfolios.CORE_SOLUTIONS?.length, '+ featured:', Boolean(extracted.practicePortfolios.AI_FEATURED_SOLUTION));
console.log('- servicesSection.SERVICE_SHOWCASES:', extracted.servicesSection.SERVICE_SHOWCASES?.length);
console.log('- pillarClients.BRAND_PARTNERS:', (extracted.pillarClients.BRAND_PARTNERS_ROW1?.length || 0), '+', (extracted.pillarClients.BRAND_PARTNERS_ROW2?.length || 0), 'commented spotlights:', extracted.pillarClients.STRATEGIC_SPOTLIGHTS?.length);
console.log('- livingTech commented DEFINING_PILLARS:', extracted.livingTech.DEFINING_PILLARS?.length);
console.log('- footer keys:', Object.keys(extracted.footer), 'whyChooseUs keys:', Object.keys(extracted.whyChooseUs));
console.log('- aiAutomation keys:', Object.keys(extracted.aiAutomation));
console.log('- indexHtml jsonLd graph nodes:', extracted.indexHtml.jsonLd?.[0]?.['@graph']?.length);
