import { AdminPageHeader } from "@/components/admin/page-parts"

import { ExportPanel, ImportPanel } from "./import-export-panels"

export default function AdminImportExportPage() {
  return (
    <>
      <AdminPageHeader title="JSON 일괄 임포트 · 백업" description="스키마 검증 후 FK 순서대로 대량 Upsert · 마스터 16개 테이블 백업" />
      <div className="grid gap-4 lg:grid-cols-2">
        <ExportPanel />
        <ImportPanel />
      </div>
    </>
  )
}
