#!/usr/bin/env node
/* ============================================================
   Pull the standard colour icons out of a local clone of
   github.com/cncf/artwork, normalise them, and write:

     logos/cncf/<key>.svg   the cleaned artwork
     artwork.js             ART = { key: {f, c} | {q:1} }

   The page prefers ART over its own fallbacks, so anything
   listed in MISSING renders as a "?" tile until real artwork
   turns up. To adopt a new icon: drop it in the artwork clone
   (or add a path below), move its key out of MISSING, re-run.

     node tools/sync-cncf-icons.mjs [path-to-artwork-clone]

   This is a one-off generator, not a build step — its output is
   committed, and the site never runs it.
   ============================================================ */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, unlinkSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');
const ART_REPO = resolve(process.argv[2] || join(REPO, '..', 'artwork'));
const AWS_PKG = resolve(process.argv[3] || '/tmp/aws-icons-dl/x');
const EXTRA_DIR = resolve(process.argv[4] || '/tmp/landscape-dl/logos');
const OUT_DIR = join(REPO, 'logos', 'cncf');
const AWS_OUT = join(REPO, 'logos', 'aws');
const EXTRA_OUT = join(REPO, 'logos', 'vendor');

/* registry key -> project directory under <artwork>/projects */
const MAP = {
  'kubernetes':    'kubernetes',
  'helm':          'helm',
  'prometheus':    'prometheus',
  'etcd':          'etcd',
  'istio':         'istio',
  'envoy':         'envoy',
  'containerd':    'containerd',
  'cri-o':         'crio',
  'cni':           'cni',
  'cilium':        'cilium',
  'metallb':       'metallb',
  'grpc':          'grpc',
  'harbor':        'harbor',
  'keycloak':      'keycloak',
  'jaeger':        'jaeger',
  'fluentd':       'fluentd',
  'fluent bit':    'fluentd/fluentbit',
  'argo cd':       'argo',
  'flux cd':       'flux',
  'backstage':     'backstage',
  'opentelemetry': 'opentelemetry',
  'cert-manager':  'cert-manager',
  'opentofu':      'opentofu',
  'opa':           'open-policy-agent'
};

/* registry key -> AWS Architecture Icon, by service-icon basename.
   These already come as a square with their own category gradient,
   so they are rendered full-bleed rather than on a plate. The whole
   AWS set is taken from here, not from the monochrome brand marks,
   so the Cloud shelves read as one family.

   Source: the official package linked from
   https://aws.amazon.com/architecture/icons/ — AWS grants its use in
   architecture diagrams, docs and presentations. The marks remain
   Amazon's trademarks; nothing here implies AWS endorsement. */
const AWS = {
  'ec2':                 'Arch_Amazon-EC2',
  'ecs':                 'Arch_Amazon-Elastic-Container-Service',
  'eks':                 'Arch_Amazon-Elastic-Kubernetes-Service',
  'fargate':             'Arch_AWS-Fargate',
  'lambda':              'Arch_AWS-Lambda',
  's3':                  'Arch_Amazon-Simple-Storage-Service',
  'ebs':                 'Arch_Amazon-Elastic-Block-Store',
  'api gateway':         'Arch_Amazon-API-Gateway',
  'eventbridge':         'Arch_Amazon-EventBridge',
  'step functions':      'Arch_AWS-Step-Functions',
  'image builder':       'Arch_Amazon-EC2-Image-Builder',
  'cloudformation':      'Arch_AWS-CloudFormation',
  'control tower':       'Arch_AWS-Control-Tower',
  'aft':                 'Arch_AWS-Control-Tower',   /* a Control Tower solution */
  'organizations':       'Arch_AWS-Organizations',
  'scp':                 'Arch_AWS-Organizations',   /* an Organizations feature */
  'service catalog':     'Arch_AWS-Service-Catalog',
  'config':              'Arch_AWS-Config',
  'codepipeline':        'Arch_AWS-CodePipeline',
  'codebuild':           'Arch_AWS-CodeBuild',
  'ecr':                 'Arch_Amazon-Elastic-Container-Registry',
  'rds':                 'Arch_Amazon-RDS',
  'dynamodb':            'Arch_Amazon-DynamoDB',
  'elasticache':         'Arch_Amazon-ElastiCache',
  'amazon mq':           'Arch_Amazon-MQ',
  'kinesis':             'Arch_Amazon-Kinesis-Data-Streams',
  'cloudwatch':          'Arch_Amazon-CloudWatch',
  'iam':                 'Arch_AWS-Identity-and-Access-Management',
  'iam identity center': 'Arch_AWS-IAM-Identity-Center',
  'cognito':             'Arch_Amazon-Cognito',
  'secrets manager':     'Arch_AWS-Secrets-Manager',
  'security hub':        'Arch_AWS-Security-Hub',
  'guardduty':           'Arch_Amazon-GuardDuty',
  'inspector':           'Arch_Amazon-Inspector',
  'macie':               'Arch_Amazon-Macie',
  'vpc':                 'Arch_Amazon-Virtual-Private-Cloud',
  'ipam':                'Arch_Amazon-Virtual-Private-Cloud', /* VPC IP Address Manager */
  'tgw':                 'Arch_AWS-Transit-Gateway',
  'transit gateway':     'Arch_AWS-Transit-Gateway',
  'network firewall':    'Arch_AWS-Network-Firewall',
  'route 53':            'Arch_Amazon-Route-53',
  'bedrock':             'Arch_Amazon-Bedrock',
  'elb':                 'Arch_Elastic-Load-Balancing',
  'waf':                 'Arch_AWS-WAF',
  'kms':                 'Arch_AWS-Key-Management-Service',
  'acm':                 'Arch_AWS-Certificate-Manager',
  'managed microsoft ad':'Arch_AWS-Directory-Service',
  'systems manager':     'Arch_AWS-Systems-Manager',
  'cloudtrail':          'Arch_AWS-CloudTrail',
  'cost explorer':       'Arch_AWS-Cost-Explorer',
  'sqs':                 'Arch_Amazon-Simple-Queue-Service',
  'agentcore':           'Arch_Amazon-Bedrock-AgentCore',
  'aurora':              'Arch_Amazon-Aurora'
  /* Trimmed as peripheral to the work on show: Batch, EFS, Backup,
     CloudFront, Global Accelerator, Direct Connect, Site-to-Site VPN,
     PrivateLink, Aurora, Redshift, Athena, Glue, OpenSearch Service,
     SNS, Detective, Shield, Firewall Manager, Security Lake, Audit
     Manager, Trusted Advisor, RAM, CDK, CodeDeploy, CodeArtifact,
     SageMaker. Each is one line away from coming back. */
};

/* Artwork already sitting in logos/vendor/, added by hand rather than
   fetched — the vendor publishes it but not at a stable URL.
   key -> [file, full-bleed?] */
const LOCAL = {
  'sonatype':    ['sonatype.svg'],
  'sonarqube':   ['sonarqube.svg'],
  'antigravity': ['antigravity.svg', true]   /* ships its own backing square */
};

/* Everything the two sets above don't cover, staged in one directory
   by tools/fetch-vendor-logos.sh. Most come from cncf/landscape's
   hosted_logos, a few straight from the vendor. [file, themeColour?]
   — a colour is only given for raster art, where it can't be read
   out of the file. */
const EXTRA = {
  'karpenter':      ['karpenter.svg'],
  'checkov':        ['checkov.svg'],
  'blackduck':      ['blackduck.svg'],
  'coverity':       ['blackduck.svg'],      /* now a Black Duck product */
  'cosign':         ['sigstore.svg'],       /* cosign is sigstore's signer */
  'loki':           ['grafana-loki.svg'],
  'mimir':          ['grafana-mimir.svg'],
  'tempo':          ['grafana-tempo.svg'],
  'calico':         ['project-calico.svg'],
  'flannel':        ['flannel.svg'],
  'haproxy':        ['haproxy.svg'],
  'sql server':     ['microsoft-sql-server.svg'],
  'docker compose': ['docker-compose.svg'],
  'docker swarm':   ['dockerswarm.svg'],
  'veracode':       ['veracode.svg'],
  'terragrunt':     ['terragrunt.png', '#6b7280'],
  'openrouter':     ['openrouter.png', '#6b7280']
};

/* Still no icon I can source. A "?" is honest; a lookalike I drew
   myself is not. Two more resolve by alias in index.html instead:
   Alertmanager -> Prometheus (its own component) and
   Nexus -> Sonatype (its vendor's mark). */
const MISSING = [];

const slug = k => k.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/* ---- pick the icon/color SVG for a project ---- */
function findIcon(projPath) {
  /* most projects use icon/color/, a few keep the colour file directly
     in icon/ (fluentbit, for one) */
  for (const dir of [join(ART_REPO, 'projects', projPath, 'icon', 'color'),
                     join(ART_REPO, 'projects', projPath, 'icon')]) {
    if (!existsSync(dir)) continue;
    const svgs = readdirSync(dir)
      .filter(f => f.endsWith('.svg') && /color/i.test(f) && !/reversed/i.test(f));
    if (!svgs.length) continue;
    // prefer the plain "<name>-icon-color.svg" over light/alt variants
    return join(dir, svgs.find(f => /icon[-_]color\.svg$/.test(f)) || svgs[0]);
  }
  return null;
}

/* ---- strip the bits that break inlining or bloat the file ---- */
function clean(svg) {
  return svg
    .replace(/<\?xml[\s\S]*?\?>/g, '')
    .replace(/<!DOCTYPE[\s\S]*?>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\s*\n\s*/g, ' ')
    .replace(/>\s+</g, '><')
    .trim();
}

/* ---- the icon's main theme colour: most-used saturated fill ---- */
function dominant(svg) {
  const hits = {};
  const push = hex => {
    let h = hex.toLowerCase();
    if (h.length === 4) h = '#' + [...h.slice(1)].map(c => c + c).join('');
    if (h.length !== 7) return;
    const r = parseInt(h.slice(1, 3), 16),
          g = parseInt(h.slice(3, 5), 16),
          b = parseInt(h.slice(5, 7), 16);
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const sat = max === 0 ? 0 : (max - min) / max;
    if (max > 240 && sat < 0.1) return;      // white-ish
    if (max < 28) return;                    // black-ish
    if (sat < 0.12) return;                  // grey
    hits[h] = (hits[h] || 0) + 1;
  };
  for (const m of svg.matchAll(/fill\s*[:=]\s*"?\s*(#[0-9a-fA-F]{3,6})/g)) push(m[1]);
  for (const m of svg.matchAll(/stop-color\s*[:=]\s*"?\s*(#[0-9a-fA-F]{3,6})/g)) push(m[1]);
  const ranked = Object.entries(hits).sort((a, b) => b[1] - a[1]);
  return ranked.length ? ranked[0][0] : '#6b7280';
}

/* ---- how wide the art is, so its tile can take the same shape.
   Clamped: a 4:1 lockup at tile height would be unreadable, and a
   very tall one would tower over its neighbours. ---- */
function ratio(file, body) {
  let ar = 1;
  if (file.endsWith('.png')) {
    const b = readFileSync(file);                 /* IHDR: w,h at 16..24 */
    if (b.length > 24) ar = b.readUInt32BE(16) / b.readUInt32BE(20);
  } else {
    const vb = body.match(/viewBox="\s*([-\d.eE]+)[,\s]+([-\d.eE]+)[,\s]+([-\d.eE]+)[,\s]+([-\d.eE]+)/);
    if (vb) ar = parseFloat(vb[3]) / parseFloat(vb[4]);
    else {
      const w = body.match(/\swidth="([\d.]+)/), h = body.match(/\sheight="([\d.]+)/);
      if (w && h && +h[1] > 0) ar = +w[1] / +h[1];
    }
  }
  if (!isFinite(ar) || ar <= 0) ar = 1;
  /* Landscape art is often a logo+wordmark lockup at 4:1. Given its
     true ratio such a tile swallows a whole row of the palette, so
     the shape is capped and the art letterboxes inside it. */
  return Math.round(Math.min(2, Math.max(0.78, ar)) * 100) / 100;
}

/* ---- go ---- */
if (!existsSync(join(ART_REPO, 'projects'))) {
  console.error(`no artwork clone at ${ART_REPO}\n` +
    `pass the path: node tools/sync-cncf-icons.mjs ../artwork`);
  process.exit(1);
}
mkdirSync(OUT_DIR, { recursive: true });

const rows = [];
const report = { ok: [], gone: [] };

for (const [key, proj] of Object.entries(MAP)) {
  const src = findIcon(proj);
  if (!src) { report.gone.push(`${key} (projects/${proj})`); continue; }
  const body = clean(readFileSync(src, 'utf8'));
  const file = `${slug(key)}.svg`;
  writeFileSync(join(OUT_DIR, file), body + '\n');
  const c = dominant(body);
  const ar = ratio(src, body);
  rows.push(`  ${JSON.stringify(key)}:{f:'logos/cncf/${file}', c:'${c}'` +
            `${ar !== 1 ? `, ar:${ar}` : ''}}`);
  report.ok.push(`${key.padEnd(16)} cncf  ${c}  ar=${ar}  ${(body.length / 1024).toFixed(1)}KB`);
}

/* ---- staged vendor / landscape artwork ---- */
if (existsSync(EXTRA_DIR)) {
  mkdirSync(EXTRA_OUT, { recursive: true });
  for (const [key, [name, colour]] of Object.entries(EXTRA)) {
    const src = join(EXTRA_DIR, name);
    if (!existsSync(src)) { report.gone.push(`${key} (${name})`); continue; }
    const raster = name.endsWith('.png');
    const body = raster ? null : clean(readFileSync(src, 'utf8'));
    const out = `${slug(key)}${raster ? '.png' : '.svg'}`;
    writeFileSync(join(EXTRA_OUT, out), raster ? readFileSync(src) : body + '\n');
    const c = colour || dominant(body);
    const ar = ratio(src, body);
    rows.push(`  ${JSON.stringify(key)}:{f:'logos/vendor/${out}', c:'${c}'` +
              `${ar !== 1 ? `, ar:${ar}` : ''}}`);
    report.ok.push(`${key.padEnd(16)} vend  ${c}  ar=${ar}  ${name}`);
  }
} else {
  console.error(`! nothing staged at ${EXTRA_DIR} — run tools/fetch-vendor-logos.sh`);
}
/* ---- AWS architecture icons: square, own gradient, so full-bleed ---- */
if (existsSync(AWS_PKG)) {
  mkdirSync(AWS_OUT, { recursive: true });
  const index = new Map();
  (function walk(dir) {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.name === '__MACOSX') continue;
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('_64.svg')) index.set(e.name.replace(/_64\.svg$/, ''), p);
    }
  })(join(AWS_PKG, 'Architecture-Service-Icons_07312026'));

  for (const [key, base] of Object.entries(AWS)) {
    const src = index.get(base);
    if (!src) { report.gone.push(`${key} (${base})`); continue; }
    const body = clean(readFileSync(src, 'utf8'));
    const file = `${slug(key)}.svg`;
    writeFileSync(join(AWS_OUT, file), body + '\n');
    rows.push(`  ${JSON.stringify(key)}:{f:'logos/aws/${file}', c:'${dominant(body)}', b:1}`);
    report.ok.push(`${key.padEnd(20)} aws  ${base}`);
  }
} else {
  console.error(`! no AWS icon package at ${AWS_PKG} — skipping the AWS set`);
}

/* ---- hand-added artwork already in the repo ---- */
for (const [key, [name, full]] of Object.entries(LOCAL)) {
  const src = join(EXTRA_OUT, name);
  if (!existsSync(src)) { report.gone.push(`${key} (logos/vendor/${name})`); continue; }
  const body = readFileSync(src, 'utf8');
  const c = dominant(body);
  const ar = ratio(src, body);
  rows.push(`  ${JSON.stringify(key)}:{f:'logos/vendor/${name}', c:'${c}'` +
            `${ar !== 1 ? `, ar:${ar}` : ''}${full ? ', b:1' : ''}}`);
  report.ok.push(`${key.padEnd(16)} local ${c}  ar=${ar}  ${name}`);
}

for (const key of MISSING) rows.push(`  ${JSON.stringify(key)}:{q:1}`);

const header = `/* ============================================================
   Standard icon artwork. Generated by tools/sync-cncf-icons.mjs
   from a clone of github.com/cncf/artwork — do not hand-edit.

   f = the colour SVG, under logos/
   c = the icon's main theme colour, used for its tile's border
   b = the artwork brings its own background: render it full-bleed
   q = no artwork yet; the page draws a "?" tile

   Sources: github.com/cncf/artwork (Apache-2.0 / CC-BY) and the
   AWS Architecture Icons package linked from
   aws.amazon.com/architecture/icons/. Every mark remains the
   trademark of its project or of Amazon; none of this implies
   endorsement by either.
   ============================================================ */
const ART = {
`;
writeFileSync(join(REPO, 'artwork.js'), header + rows.join(',\n') + '\n};\n');

/* ---- drop files no row points at any more, so dropping an entry
   above really does remove its weight from the repo ---- */
const keep = new Set(rows.flatMap(r => {
  const m = r.match(/f:'logos\/([^']+)'/);
  return m ? [m[1]] : [];
}));
let pruned = 0;
for (const [dir, prefix] of [[OUT_DIR, 'cncf'], [AWS_OUT, 'aws'], [EXTRA_OUT, 'vendor']]) {
  if (!existsSync(dir)) continue;
  for (const f of readdirSync(dir)) {
    if (keep.has(`${prefix}/${f}`)) continue;
    unlinkSync(join(dir, f));
    pruned++;
  }
}

console.log(report.ok.join('\n'));
if (report.gone.length) console.log('\nNOT FOUND:\n  ' + report.gone.join('\n  '));
console.log(`\n${report.ok.length} icons copied, ${pruned} stale file(s) pruned, ` +
            `${MISSING.length} marked "?" -> artwork.js`);
