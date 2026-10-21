// Static image imports resolved by Metro (expo 58's `expo/types` no longer declares these).
declare module "*.png" {
  const source: import("react-native").ImageSourcePropType;
  export default source;
}
declare module "*.jpg" {
  const source: import("react-native").ImageSourcePropType;
  export default source;
}
declare module "*.jpeg" {
  const source: import("react-native").ImageSourcePropType;
  export default source;
}
declare module "*.gif" {
  const source: import("react-native").ImageSourcePropType;
  export default source;
}
declare module "*.webp" {
  const source: import("react-native").ImageSourcePropType;
  export default source;
}
