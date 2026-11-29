import { ContentListPage } from "@/components/crm/content/ContentListPage";
import { packagesDef } from "../../packages";

export default function Page() {
  return <ContentListPage def={packagesDef} />;
}
