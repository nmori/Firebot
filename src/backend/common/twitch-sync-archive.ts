import { ProfileManager } from "./profile-manager";

/**
 * Twitch と同期する保存データ（チャンネル特典・パワーアップ）の退避先。
 *
 * 同期時に Twitch 側で見つからなくなった項目は、以前は効果リストごと削除されていた。
 * 別アカウントでのログインや、PC 移行時の取り違えだけで設定が失われるため、
 * 削除せずにこのアーカイブへ退避し、同じ ID が Twitch に再び現れたら自動で戻す。
 */

type SyncableEntry = {
    id: string;
    twitchData?: { broadcasterId?: string };
};

export type ArchiveReason = "not-found" | "different-broadcaster";

export type ArchivedTwitchEntry<T> = {
    archivedAt: string;
    reason: ArchiveReason;
    entry: T;
};

export type TwitchSyncArchiveData<T> = Record<string, ArchivedTwitchEntry<T>>;

export type ReconcileResult<T> = {
    /** 同期対象（保存済み + アーカイブから戻したもの）。Twitch に無いものも含むので、従来どおり後段で除外する */
    candidates: T[];
    /** 書き込むべきアーカイブ */
    archive: TwitchSyncArchiveData<T>;
    /** アーカイブから戻した ID */
    restoredIds: string[];
    /** 今回アーカイブへ退避した ID と理由 */
    archived: { id: string, reason: ArchiveReason }[];
};

export const DEFAULT_MAX_ARCHIVE_ENTRIES = 200;

function trimArchive<T>(archive: TwitchSyncArchiveData<T>, maxEntries: number): TwitchSyncArchiveData<T> {
    const entries = Object.entries(archive);
    if (entries.length <= maxEntries) {
        return archive;
    }

    return Object.fromEntries(
        entries
            .sort(([, a], [, b]) => (b.archivedAt ?? "").localeCompare(a.archivedAt ?? ""))
            .slice(0, maxEntries)
    );
}

export function reconcileWithTwitch<T extends SyncableEntry>(params: {
    saved: T[];
    twitchIds: Set<string>;
    currentBroadcasterId?: string;
    archive: TwitchSyncArchiveData<T>;
    now?: Date;
    maxArchiveEntries?: number;
}): ReconcileResult<T> {
    const {
        saved,
        twitchIds,
        currentBroadcasterId,
        now = new Date(),
        maxArchiveEntries = DEFAULT_MAX_ARCHIVE_ENTRIES
    } = params;

    const savedIds = new Set(saved.map(s => s.id));
    const archive: TwitchSyncArchiveData<T> = {};

    // 保存データ側に既に戻っているものはアーカイブから外す（前回の復元分の後始末）
    for (const [id, archived] of Object.entries(params.archive ?? {})) {
        if (!savedIds.has(id) && archived?.entry != null) {
            archive[id] = archived;
        }
    }

    // Twitch に同じ ID が再び現れたものは保存データへ戻す。
    // アーカイブからはまだ消さない: 本体の書き込みが終わる前に落ちても失われないよう、次回の同期で後始末する
    const restored = Object.entries(archive)
        .filter(([id]) => twitchIds.has(id))
        .map(([, archived]) => structuredClone(archived.entry));

    // Twitch に無い保存データは削除せず退避する。後段で twitchData が書き換えられるので複製して持つ
    const archived: { id: string, reason: ArchiveReason }[] = [];
    const nowIso = now.toISOString();
    for (const entry of saved) {
        if (twitchIds.has(entry.id)) {
            continue;
        }

        const entryBroadcasterId = entry.twitchData?.broadcasterId;
        const reason: ArchiveReason = entryBroadcasterId && currentBroadcasterId && entryBroadcasterId !== currentBroadcasterId
            ? "different-broadcaster"
            : "not-found";

        archive[entry.id] = {
            archivedAt: nowIso,
            reason,
            entry: structuredClone(entry)
        };
        archived.push({ id: entry.id, reason });
    }

    return {
        candidates: saved.concat(restored),
        archive: trimArchive(archive, maxArchiveEntries),
        restoredIds: restored.map(r => r.id),
        archived
    };
}

export class TwitchSyncArchive<T> {
    constructor(private readonly dbName: string) {}

    load(): TwitchSyncArchiveData<T> {
        try {
            const data = ProfileManager.getJsonDbInProfile(this.dbName).getData("/") as TwitchSyncArchiveData<T>;
            return data && typeof data === "object" ? data : {};
        } catch {
            return {};
        }
    }

    save(archive: TwitchSyncArchiveData<T>): void {
        ProfileManager.getJsonDbInProfile(this.dbName).push("/", archive);
    }
}
