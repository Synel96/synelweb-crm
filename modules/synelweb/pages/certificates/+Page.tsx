import { ContentListPage } from "@/components/crm/content/ContentListPage";
import { certificatesDef } from "../../certificates";

export default function Page() {
  return <ContentListPage def={certificatesDef} />;
}
