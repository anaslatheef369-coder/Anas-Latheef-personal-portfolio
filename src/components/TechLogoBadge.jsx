import React from 'react';
import {
  Activity,
  Bot,
  Boxes,
  Brain,
  Cloud,
  Cpu,
  Database,
  FileCode2,
  GitBranch,
  Globe,
  KeyRound,
  Layers,
  LineChart,
  Lock,
  Network,
  PackageCheck,
  Radar,
  Radio,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Webhook,
  Workflow,
  Zap,
} from 'lucide-react';

// Crisp custom SVG marks for flagship technology brands/concepts + Lucide icons for domain capabilities
const CUSTOM_SVGS = {
  python: (className) => (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M11.9 3C7.9 3 8.2 4.7 8.2 4.7V6.6H12V7.2H6.7C6.7 7.2 4 6.9 4 11C4 15.1 6.4 14.9 6.4 14.9H7.8V13C7.8 13 7.7 10.6 10.1 10.6H13.9C13.9 10.6 16 10.6 16 8.5V5.1C16 5.1 16.3 3 11.9 3ZM9.8 4.4C10.2 4.4 10.6 4.7 10.6 5.2C10.6 5.6 10.2 6 9.8 6C9.3 6 9 5.6 9 5.2C9 4.7 9.3 4.4 9.8 4.4Z"
        fill="currentColor"
      />
      <path
        d="M12.1 21C16.1 21 15.8 19.3 15.8 19.3V17.4H12V16.8H17.3C17.3 16.8 20 17.1 20 13C20 8.9 17.6 9.1 17.6 9.1H16.2V11C16.2 11 16.3 13.4 13.9 13.4H10.1C10.1 13.4 8 13.4 8 15.5V18.9C8 18.9 7.7 21 12.1 21ZM14.2 19.6C13.8 19.6 13.4 19.3 13.4 18.8C13.4 18.4 13.8 18 14.2 18C14.7 18 15 18.4 15 18.8C15 19.3 14.7 19.6 14.2 19.6Z"
        fill="currentColor"
        opacity="0.72"
      />
    </svg>
  ),
  aws: (className) => (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4.5 14.5C7.6 17.4 13.2 18.2 18.4 15.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M16.4 14.6L19.4 15.4L18 18.1"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7 11.5L9.2 6.2L11.4 11.5M7.8 9.8H10.6M13.2 6.2L14.5 11.5L16.2 7.6L17.9 11.5L19.2 6.2"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  azure: (className) => (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M10.2 4L4.2 18.2H8.4L13.5 6.8L10.2 4Z"
        fill="currentColor"
        opacity="0.88"
      />
      <path
        d="M13.2 8.2L9.6 16.4L15.4 18.2H19.8L13.2 8.2Z"
        fill="currentColor"
        opacity="0.62"
      />
    </svg>
  ),
  docker: (className) => (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="8.5" width="2.8" height="2.6" rx="0.4" fill="currentColor" />
      <rect x="9.6" y="8.5" width="2.8" height="2.6" rx="0.4" fill="currentColor" />
      <rect x="13.2" y="8.5" width="2.8" height="2.6" rx="0.4" fill="currentColor" />
      <rect x="9.6" y="5.1" width="2.8" height="2.6" rx="0.4" fill="currentColor" opacity="0.85" />
      <path
        d="M3.5 12.6H17.6C18.6 12.6 19.6 11.8 20.5 11.2C20.2 14.5 17.8 18.2 12.2 18.2C7.2 18.2 4 16 3.5 12.6Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  ),
  n8n: (className) => (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="5.5" cy="12" r="2.3" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="12" cy="7" r="2.3" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="12" cy="17" r="2.3" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="18.5" cy="12" r="2.3" fill="currentColor" />
      <path
        d="M7.6 10.9L9.9 8.4M7.6 13.1L9.9 15.6M14.1 8.4L16.4 10.6M14.1 15.6L16.4 13.4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  ),
  blockchain: (className) => (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3.5L18.5 7.2V14.8L12 18.5L5.5 14.8V7.2L12 3.5Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M12 11L18.5 7.2M12 11L5.5 7.2M12 11V18.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  ),
};

const LUCIDE_MAP = {
  brain: Brain,
  llm: Sparkles,
  agent: Bot,
  multiagent: Network,
  agentic: Cpu,
  rag: Layers,
  'model-api': Webhook,
  orchestration: Workflow,
  decision: TrendingUp,
  context: FileCode2,
  workflow: Workflow,
  api: Webhook,
  iwa: Zap,
  autonomous: Activity,
  rpa: Bot,
  'ai-auto': Sparkles,
  database: Database,
  sql: Database,
  'python-ds': LineChart,
  ml: Brain,
  predictive: TrendingUp,
  forecast: LineChart,
  'data-eng': Layers,
  bigdata: Server,
  streaming: Activity,
  bi: LineChart,
  cloud: Cloud,
  serverless: Zap,
  'cloud-db': Database,
  cicd: GitBranch,
  iac: FileCode2,
  shield: ShieldCheck,
  'cloud-sec': ShieldCheck,
  'app-sec': Lock,
  'api-sec': KeyRound,
  iam: KeyRound,
  privacy: Lock,
  'ai-sec': ShieldAlert,
  threat: Radar,
  cpu: Cpu,
  iot: Radio,
  rfid: Radio,
  twin: Boxes,
  edge: Cpu,
  industry4: Globe,
  autonomy: Bot,
  'supply-chain': Network,
  warehouse: PackageCheck,
};

export const TechLogoBadge = ({
  logoKey = 'cpu',
  accent = '#F6CBD4',
  isDay = false,
  size = 'md',
}) => {
  const iconCls = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  const boxCls = size === 'sm' ? 'w-7 h-7 rounded-md' : 'w-8 h-8 rounded-lg';

  const customRenderer = CUSTOM_SVGS[logoKey];
  const LucideIcon = LUCIDE_MAP[logoKey] || Cpu;

  return (
    <span
      className={`${boxCls} inline-flex items-center justify-center border shrink-0`}
      style={
        isDay
          ? {
              borderColor: 'rgba(74, 15, 36, 0.22)',
              backgroundColor: '#FFEAEE',
              color: '#4A0F24',
            }
          : {
              borderColor: `${accent}55`,
              backgroundColor: `${accent}16`,
              color: accent,
            }
      }
      aria-hidden="true"
    >
      {customRenderer ? customRenderer(iconCls) : <LucideIcon className={iconCls} />}
    </span>
  );
};
