package com.bibigyn.app.util

import com.bibigyn.app.data.ApiService
import com.bibigyn.app.data.FileItem
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope

/**
 * CrossFolderPlaylist — v1.2.0
 *
 * Ports the web platform's `loadCrossFolderPlaylist` to Kotlin. When a lesson
 * folder contains a single video, we scan the parent folder's sibling
 * subfolders (6 at a time) and assemble a playlist that spans the whole
 * subject. Each entry is tagged with a `folderLabel` (the subfolder name) so
 * the playlist sidebar can disambiguate `video.mp4` across folders, and a
 * `folderPath` so per-(folder, video) resume keys stay correct.
 *
 * Only `org.json`, `OkHttp` (via ApiService) and `kotlinx.coroutines` are
 * used — no new dependencies.
 */
object CrossFolderPlaylist {

    /** Cap on how many sibling folders we scan (matches the web's 200 cap). */
    private const val MAX_SIBLINGS = 200

    /** How many subfolders we list concurrently (matches the web's 6-way fan-out). */
    private const val CONCURRENCY = 6

    /**
     * Result of a cross-folder playlist build.
     *
     * v2.1.48 — [hadFailure]: true when ANY listing (parent or a
     * sibling) failed (network / D1 quota / session). A failed listing
     * reads as "empty" via orEmpty(), so without this flag a transient
     * failure looked exactly like a single-video course and the caller
     * never retried.
     */
    data class Result(
        val items: List<FileItem>,
        val startIndex: Int,
        val hadFailure: Boolean = false
    )

    /**
     * Builds a cross-folder playlist whose root is the parent of [currentPath].
     *
     * [clickedVideo] is the FileItem the user tapped — used to locate the start
     * index in the assembled playlist.
     *
     * Behaviour:
     *  1. Compute the parent path (strip the last segment of [currentPath]).
     *  2. List the parent's children, keep only folders (cap [MAX_SIBLINGS]).
     *  3. For each sibling, list its contents ([CONCURRENCY] at a time) and
     *     collect the videos.
     *  4. Tag every video with `folderLabel` + `folderPath`, sort
     *     numeric-aware by folder then name.
     *  5. Return the list + the index of [clickedVideo] within it.
     *
     * If the parent has no subfolders or all subfolders are empty, falls back
     * to a single-item playlist containing just [clickedVideo].
     */
    suspend fun build(
        currentPath: String,
        clickedVideo: FileItem,
        api: ApiService
    ): Result {
        val parentPath = parentOf(currentPath)

        // R19B (P1): FolderResult — best-effort: qualquer falha
        // (expirada ou transitória) vale como lista vazia aqui.
        // v2.1.48: a falha fica REGISTADA (hadFailure) — o chamador
        // distingue "curso de 1 vídeo confirmado" de "não consegui
        // listar" e tenta outra vez em vez de desistir em silêncio.
        val parentResult = api.listFolder(parentPath)
        var hadFailure = parentResult.filesOrNull == null
        val siblings = parentResult.orEmpty()
            .filter { it.isFolder }
            .take(MAX_SIBLINGS)

        if (siblings.isEmpty()) {
            return Result(listOf(clickedVideo.withFolder(currentPath)), 0, hadFailure)
        }

        // Concurrently scan each sibling subfolder in batches of CONCURRENCY.
        val scanned = mutableListOf<Pair<String, List<FileItem>>>()
        for (chunk in siblings.chunked(CONCURRENCY)) {
            val batch = coroutineScope {
                chunk.map { sib ->
                    async {
                        val subPath = joinPath(parentPath, sib.name)
                        val result = api.listFolder(subPath)
                        if (result.filesOrNull == null) {
                            subPath to (null as List<FileItem>?)
                        } else {
                            subPath to result.orEmpty()
                                .filter { it.isVideo && !it.link.isNullOrEmpty() }
                        }
                    }
                }.awaitAll()
            }
            for ((subPath, files) in batch) {
                if (files == null) hadFailure = true
                else scanned.add(subPath to files)
            }
        }

        // Flatten + tag with folderLabel/folderPath.
        val tagged = mutableListOf<FileItem>()
        for ((subPath, vids) in scanned) {
            val label = folderLabelFromPath(subPath)
            for (v in vids) {
                tagged.add(v.copy(folderLabel = label, folderPath = subPath))
            }
        }

        // Sort numeric-aware by folderLabel, then by name.
        tagged.sortWith(
            compareBy({ naturalKey(it.folderLabel ?: "") }, { naturalKey(it.name) })
        )

        if (tagged.isEmpty()) {
            return Result(listOf(clickedVideo.withFolder(currentPath)), 0, hadFailure)
        }

        // v2.1.48 — localizar o vídeo tocado de forma TOLERANTE.
        // Antes era igualdade exacta de strings (nome + folderPath
        // construído por joinPath): qualquer diferença de
        // normalização (barra final, %20 vs espaço) punha o índice a
        // 0, o alvo passava a ser o 1.º vídeo da 1.ª pasta e o
        // chamador DESCARTAVA a playlist inteira em silêncio.
        // Escada: (pasta normalizada + nome) → (último segmento da
        // pasta + nome) → (só nome) → INSERIR o item actual na
        // posição ordenada natural em vez de descartar a lista.
        val wantedPath = normalizePath(currentPath)
        val wantedSegment = folderLabelFromPath(currentPath)
        var start = tagged.indexOfFirst {
            it.name == clickedVideo.name &&
                normalizePath(it.folderPath ?: "") == wantedPath
        }
        if (start < 0) {
            start = tagged.indexOfFirst {
                it.name == clickedVideo.name &&
                    folderLabelFromPath(it.folderPath ?: "") == wantedSegment
            }
        }
        if (start < 0) {
            start = tagged.indexOfFirst { it.name == clickedVideo.name }
        }
        if (start < 0) {
            val self = clickedVideo.withFolder(currentPath)
            val order = compareBy<FileItem>(
                { naturalKey(it.folderLabel ?: "") }, { naturalKey(it.name) }
            )
            var insertAt = tagged.size
            for (i in tagged.indices) {
                if (order.compare(tagged[i], self) > 0) { insertAt = i; break }
            }
            tagged.add(insertAt, self)
            start = insertAt
        }

        return Result(tagged, start, hadFailure)
    }

    // ──────────────────── path helpers ────────────────────

    /** Strips the last segment of a path: "/0:/PF/Bloco I/Dir/" → "/0:/PF/Bloco I/". */
    private fun parentOf(path: String): String {
        val p = if (path.endsWith("/")) path.dropLast(1) else path
        val idx = p.lastIndexOf('/')
        return if (idx < 0) "/" else p.substring(0, idx + 1)
    }

    private fun joinPath(parent: String, name: String): String {
        val p = if (parent.endsWith("/")) parent else "$parent/"
        return "$p$name/"
    }

    /** Short label for a subfolder path: last segment, no trailing slash. */
    private fun folderLabelFromPath(path: String): String {
        val p = if (path.endsWith("/")) path.dropLast(1) else path
        val idx = p.lastIndexOf('/')
        return if (idx < 0) p else p.substring(idx + 1)
    }

    /**
     * v2.1.48 — forma canónica p/ COMPARAR caminhos: sem barra final
     * e com as sequências %XX descodificadas (o folderPath guardado
     * num recent pode vir com %20 onde a varredura monta o caminho
     * com o nome cru). O '+' NÃO é tocado (não é espaço em caminhos).
     */
    private fun normalizePath(path: String): String {
        var p = percentDecode(path).trim()
        while (p.length > 1 && p.endsWith("/")) p = p.dropLast(1)
        return p
    }

    /** Descodifica %XX (UTF-8) sem tocar em mais nada. */
    private fun percentDecode(s: String): String {
        if (!s.contains('%')) return s
        val bytes = java.io.ByteArrayOutputStream(s.length)
        var i = 0
        while (i < s.length) {
            val c = s[i]
            if (c == '%' && i + 2 < s.length) {
                val hex = s.substring(i + 1, i + 3)
                val v = hex.toIntOrNull(16)
                if (v != null) {
                    bytes.write(v)
                    i += 3
                    continue
                }
            }
            bytes.write(c.toString().toByteArray(Charsets.UTF_8))
            i++
        }
        return String(bytes.toByteArray(), Charsets.UTF_8)
    }

    /**
     * Natural sort key: zero-pads digit runs so "001 - ..." sorts before
     * "002 - ..." (and "10" before "100") under a plain lexicographic compare.
     */
    private fun naturalKey(s: String): String {
        val sb = StringBuilder()
        val num = StringBuilder()
        var inNum = false
        for (c in s) {
            if (c.isDigit()) {
                if (!inNum) { inNum = true; num.clear() }
                num.append(c)
            } else {
                if (inNum) {
                    sb.append(num.toString().padStart(10, '0'))
                    num.clear(); inNum = false
                }
                sb.append(c)
            }
        }
        if (inNum) sb.append(num.toString().padStart(10, '0'))
        return sb.toString()
    }

    private fun FileItem.withFolder(path: String): FileItem =
        copy(folderPath = path, folderLabel = folderLabelFromPath(path))
}
