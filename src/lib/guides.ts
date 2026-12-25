export const GUIDES = [
  { slug: "train-without-a-gpu", title: "Train a model without a GPU", summary: "Use the free weekly hours on Kaggle to teach a small open model from your own examples.", kind: "Guide" },
  { slug: "prepare-your-data", title: "Prepare your training data", summary: "What to teach, how many rows you need, and the mistakes that spoil a model.", kind: "Guide" },
  { slug: "vram-calculator", title: "Will it fit on the GPU?", summary: "Estimate the graphics memory a training run needs before you start it.", kind: "Calculator" },
] as const;
