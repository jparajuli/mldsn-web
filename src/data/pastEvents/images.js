// Photos and logos for past event pages. Files live in src/assets/events/past/<year>/.
const files = import.meta.glob("../../assets/events/past/**/*.{jpg,png}", { eager: true, import: "default" });

export function pastImage(file) {
  return files[`../../assets/events/past/${file}`];
}
