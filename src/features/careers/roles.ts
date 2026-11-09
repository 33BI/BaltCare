export type Role = {
  key: "engineer" | "designer" | "support" | "partnerships";
  location: string;
  type: "fullTime";
};

export const roles: Role[] = [
  { key: "engineer", location: "Rīga · Remote", type: "fullTime" },
  { key: "designer", location: "Vilnius · Remote", type: "fullTime" },
  { key: "support", location: "Tallinn", type: "fullTime" },
  { key: "partnerships", location: "Rīga · Vilnius · Tallinn", type: "fullTime" },
];

export const careersEmail = "careers@baltcare.example";
