import { useCodexStore } from "@/stores/codexStore";
import { useTechStore } from "@/stores/techStore";
import { useUnitStore } from "@/stores/unitStore";

export type AdminImportModuleId =
    | "units"
    | "techs"
    | "codex";

export type AdminImportRefreshResult =
    | { ok: true }
    | { ok: false; message: string };

const formatRefreshError = (reason: unknown) =>
    (reason as Error)?.message ?? String(reason);

export async function refreshStoresAfterAdminImport(
    moduleId: string
): Promise<AdminImportRefreshResult> {
    try {
        switch (moduleId as AdminImportModuleId) {
            case "units":
                await useUnitStore.getState().refreshUnits();
                break;
            case "techs":
                await useTechStore.getState().refreshTechs();
                break;
            case "codex":
                await Promise.all([
                    useCodexStore.getState().loadEntries({ force: true }),
                    useCodexStore.getState().loadIdentities({ force: true }),
                ]);
                break;
            default:
                break;
        }

        return { ok: true };
    } catch (err) {
        return {
            ok: false,
            message: formatRefreshError(err),
        };
    }
}
