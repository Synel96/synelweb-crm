import { ContentListPage } from "@/components/crm/content/ContentListPage";
import { articlesDef } from "../../articles";

export default function Page() {
  return <ContentListPage def={articlesDef} />;
}
