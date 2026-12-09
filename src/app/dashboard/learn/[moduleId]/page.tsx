import { AuthGuard } from "@/components/auth-guard";
import { LessonView } from "@/components/views/lesson";

export const metadata = { title: "Lesson" };

export default async function LessonPage({
  params,
}: PageProps<"/dashboard/learn/[moduleId]">) {
  const { moduleId } = await params;
  return (
    <AuthGuard>
      <LessonView moduleId={moduleId} />
    </AuthGuard>
  );
}
