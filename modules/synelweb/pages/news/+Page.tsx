import { ContentListPage } from "@/components/crm/content/ContentListPage";
import { newsDef } from "../../news";

export default function Page() {
  return <ContentListPage def={newsDef} />;
}
