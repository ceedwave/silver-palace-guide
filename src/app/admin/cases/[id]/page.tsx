import { notFound } from "next/navigation"

import { AdminPageHeader } from "@/components/admin/page-parts"
import { StatusBadge } from "@/components/admin/status-badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { createClient } from "@/lib/supabase/server"

import { CaseForm } from "../case-form"
import { BranchTreeEditor } from "./branch-tree-editor"
import { CluePanel } from "./clue-panel"

export default async function EditCasePage({ params }: PageProps<"/admin/cases/[id]">) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const supabase = await createClient()
  const [storyCase, nodes, clues] = await Promise.all([
    supabase.from("story_cases").select("*").eq("id", id).maybeSingle(),
    supabase.from("story_nodes").select("*").eq("case_id", id).order("sort_order"),
    supabase.from("story_clues").select("*").eq("case_id", id).order("sort_order"),
  ])
  if (!storyCase.data) notFound()
  const c = storyCase.data

  return (
    <>
      <AdminPageHeader
        title={c.title}
        description={`${c.chapter_code} · slug: ${c.slug}`}
        back={{ href: "/admin/cases", label: "사건 목록" }}
        action={<StatusBadge status={c.status} publishAt={c.publish_at} />}
      />
      <Tabs defaultValue="tree">
        <TabsList className="mb-2">
          <TabsTrigger value="tree">분기 트리 ({nodes.data?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="clues">단서 ({clues.data?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="meta">사건 정보</TabsTrigger>
        </TabsList>
        <TabsContent value="tree">
          <BranchTreeEditor caseId={c.id} nodes={nodes.data ?? []} clues={clues.data ?? []} />
        </TabsContent>
        <TabsContent value="clues">
          <CluePanel caseId={c.id} caseSlug={c.slug} clues={clues.data ?? []} nodes={nodes.data ?? []} />
        </TabsContent>
        <TabsContent value="meta">
          <CaseForm key={c.updated_at} initial={c} />
        </TabsContent>
      </Tabs>
    </>
  )
}
