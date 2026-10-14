module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  roots: ["<rootDir>/tests"],
  moduleFileExtensions: ["ts", "tsx", "js"],
  moduleNameMapper: { "^(\\.{1,2}/.*)\\.js$": "$1" },
};
