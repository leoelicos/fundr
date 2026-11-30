import { index, prefix, route, type RouteConfig } from '@react-router/dev/routes';

export default [
  index('routes/home.tsx'),
  route('project/:id', 'routes/project.tsx'),
  route('login', 'routes/login.tsx'),
  route('logout', 'routes/logout.tsx'),
  route('profile', 'routes/profile.tsx'),
  route('theme', 'routes/theme.ts'),
  route('accessibility', 'routes/accessibility.tsx'),
  route('healthz', 'routes/healthz.ts'),
  ...prefix('api', [
    route('projects', 'routes/api.projects.ts'),
    route('projects/:id', 'routes/api.project.ts'),
  ]),
  route('*', 'routes/not-found.tsx'),
] satisfies RouteConfig;
