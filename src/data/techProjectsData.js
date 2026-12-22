// ============================================================================
// UNIFIED REAL-WORLD PROJECTS REGISTRY (48 / 48 EXACT 1:1 COVERAGE)
// ============================================================================
import { CORE_TECH_PROJECTS } from './techProjectsCore.js';
import { INFRA_TECH_PROJECTS } from './techProjectsInfra.js';

export const ALL_TECH_PROJECTS = [
  ...CORE_TECH_PROJECTS,
  ...INFRA_TECH_PROJECTS,
];

export const TECH_PROJECTS_BY_ID = Object.fromEntries(
  ALL_TECH_PROJECTS.map((project) => [project.techId, project])
);
