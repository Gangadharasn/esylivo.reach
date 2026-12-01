import { cn } from "@/lib/utils";

// Official technology logos from Devicon (MIT), pinned to a release. Keys are the canonical skill
// names from lib/skills.ts; skills without a logo here show as plain text.
const DEVICON = "https://cdn.jsdelivr.net/gh/devicons/devicon@v2.16.0/icons";

const ICONS: Record<string, string> = {
  JavaScript: "javascript/javascript-original",
  TypeScript: "typescript/typescript-original",
  React: "react/react-original",
  "React Native": "react/react-original",
  "Next.js": "nextjs/nextjs-original",
  Angular: "angular/angular-original",
  "Vue.js": "vuejs/vuejs-original",
  "Node.js": "nodejs/nodejs-original",
  "Express.js": "express/express-original",
  NestJS: "nestjs/nestjs-original",
  HTML: "html5/html5-original",
  CSS: "css3/css3-original",
  "Tailwind CSS": "tailwindcss/tailwindcss-original",
  Redux: "redux/redux-original",
  GraphQL: "graphql/graphql-plain",
  Python: "python/python-original",
  Django: "django/django-plain",
  Flask: "flask/flask-original",
  FastAPI: "fastapi/fastapi-original",
  Java: "java/java-original",
  Spring: "spring/spring-original",
  "C#": "csharp/csharp-original",
  ".NET": "dot-net/dot-net-original",
  "C++": "cplusplus/cplusplus-original",
  Golang: "go/go-original",
  Rust: "rust/rust-original",
  PHP: "php/php-original",
  Laravel: "laravel/laravel-original",
  Ruby: "ruby/ruby-original",
  Kotlin: "kotlin/kotlin-original",
  Swift: "swift/swift-original",
  Flutter: "flutter/flutter-original",
  Dart: "dart/dart-original",
  Android: "android/android-original",
  iOS: "apple/apple-original",
  MySQL: "mysql/mysql-original",
  PostgreSQL: "postgresql/postgresql-original",
  MongoDB: "mongodb/mongodb-original",
  Redis: "redis/redis-original",
  "SQL Server": "microsoftsqlserver/microsoftsqlserver-original",
  Oracle: "oracle/oracle-original",
  AWS: "amazonwebservices/amazonwebservices-original-wordmark",
  Azure: "azure/azure-original",
  GCP: "googlecloud/googlecloud-original",
  Docker: "docker/docker-original",
  Kubernetes: "kubernetes/kubernetes-original",
  Terraform: "terraform/terraform-original",
  Git: "git/git-original",
  Linux: "linux/linux-original",
  TensorFlow: "tensorflow/tensorflow-original",
  PyTorch: "pytorch/pytorch-original",
  Pandas: "pandas/pandas-original",
  Selenium: "selenium/selenium-original",
  Cypress: "cypressio/cypressio-original",
  Playwright: "playwright/playwright-original",
  Jest: "jest/jest-plain",
  Figma: "figma/figma-original",
  Salesforce: "salesforce/salesforce-original",
};

export function techIcon(skill: string) {
  const path = ICONS[skill];
  return path ? `${DEVICON}/${path}.svg` : "";
}

/** A skill tag with the technology's own logo when there is one. */
export function TechChip({ skill, className }: { skill: string; className?: string }) {
  const icon = techIcon(skill);
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-slate-700", className)}>
      {icon ? (
        // eslint-disable-next-line @next/next/no-img-element -- small static SVGs from the Devicon CDN
        <img src={icon} alt="" width={14} height={14} className="size-3.5 shrink-0" loading="lazy" />
      ) : null}
      {skill}
    </span>
  );
}
