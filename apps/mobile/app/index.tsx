import { Redirect } from "expo-router";
import { useSession } from "../src/lib/session";

export default function Index() {
  const { user, onboarded } = useSession();
  return <Redirect href={!user ? "/auth" : onboarded ? "/(tabs)" : "/onboarding"} />;
}
