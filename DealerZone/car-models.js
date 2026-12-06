// Image files in inventory/cars/. A browser can't list a folder, so add a
// file name here whenever you drop a new image into inventory/cars/.
// Feeds the model dropdown in the New car form.

const CAR_MODEL_FILES = [
  "c174-cla.jpg",
  // "x254-glc.jpg",
];

export const CAR_MODELS = CAR_MODEL_FILES.map((file) => `inventory/cars/${file}`);