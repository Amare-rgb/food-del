declare module "*.css" {
  const content: Record<string, unknown>;
  export default content;
}

declare module "*.module.css" {
  const classes: { [key: string]: string };
  export default classes;
}