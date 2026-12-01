package com.bibigyn.app.ui.home

import android.util.TypedValue
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.view.animation.AnimationUtils
import android.widget.Toast
import androidx.recyclerview.widget.DiffUtil
import androidx.recyclerview.widget.RecyclerView
import coil.load
import com.bibigyn.app.R
import com.bibigyn.app.data.DriveItem
import com.bibigyn.app.databinding.ItemRailCardBinding
import com.bibigyn.app.util.CardGradient
import com.bibigyn.app.util.CoverLibrary
import com.bibigyn.app.util.FocusAnimator
import com.bibigyn.app.util.TapFeedback
import com.bibigyn.app.util.TileColors
import com.bibigyn.app.util.TvAutoFit
import com.bibigyn.app.util.TvUtils
import com.bibigyn.app.util.setWordEllipsized

/**
 * v2.1.48 — item da faixa "Destaques" do topo da Home: um CURSO
 * (pasta) das raízes /7: (HIPOPRESSIVOS) ou /6: (CLUBE FIT).
 * [path] é o caminho completo da pasta (o toque abre o
 * DetailActivity por ele, pelo caminho normal).
 */
data class FeaturedCourseItem(
    val name: String,
    val path: String,
    val driveName: String,
    val driveIcon: String,
    val thumbUrl: String? = null
)

/**
 * v2.1.48 — adaptador GÉMEO do RailAdapter para a faixa Destaques
 * (mesmo cartão item_rail_card e mesma cadeia de capas: thumb do
 * 1.º vídeo → biblioteca por tipo → capa gerada do drive → arte do
 * drive). Diferenças: os itens são PASTAS (sem progresso, sem
 * "assistido", sem ⭐ de favoritos — a estrela do RailAdapter
 * gravaria a pasta como se fosse um vídeo na Minha lista).
 */
class FeaturedRailAdapter(
    private var items: List<FeaturedCourseItem>,
    private var nextFocusUpId: Int = View.NO_ID,
    private var nextFocusDownId: Int = View.NO_ID,
    private val tvCardWidthDp: Float = 200f,
    private val plainTvBody: Boolean = false,
    private val onClick: (FeaturedCourseItem) -> Unit
) : RecyclerView.Adapter<FeaturedRailAdapter.VH>() {

    // Cor fixa do Tile por caminho da pasta (TileColors, como nas
    // outras fileiras) — calculada quando os itens mudam.
    private var itemColors: List<Int> = TileColors.assign(items.map { it.path }, 1)

    private fun refreshItemColors() {
        itemColors = TileColors.assign(items.map { it.path }, 1)
    }

    fun updateItems(newItems: List<FeaturedCourseItem>): Boolean {
        if (newItems == items) return false
        val oldItems = items
        items = newItems
        refreshItemColors()
        DiffUtil.calculateDiff(object : DiffUtil.Callback() {
            override fun getOldListSize(): Int = oldItems.size
            override fun getNewListSize(): Int = newItems.size
            override fun areItemsTheSame(oldPos: Int, newPos: Int): Boolean =
                oldItems[oldPos].path == newItems[newPos].path
            override fun areContentsTheSame(oldPos: Int, newPos: Int): Boolean =
                oldItems[oldPos] == newItems[newPos]
        }).dispatchUpdatesTo(this)
        return true
    }

    private var attachedRecyclerView: RecyclerView? = null

    override fun onAttachedToRecyclerView(recyclerView: RecyclerView) {
        attachedRecyclerView = recyclerView
    }

    override fun onDetachedFromRecyclerView(recyclerView: RecyclerView) {
        if (attachedRecyclerView === recyclerView) attachedRecyclerView = null
    }

    fun updateFocusIds(upId: Int, downId: Int) {
        if (upId == nextFocusUpId && downId == nextFocusDownId) return
        nextFocusUpId = upId
        nextFocusDownId = downId
        val rv = attachedRecyclerView ?: return
        for (i in 0 until rv.childCount) {
            val child = rv.getChildAt(i)
            if (upId != View.NO_ID) child.nextFocusUpId = upId
            if (downId != View.NO_ID) child.nextFocusDownId = downId
        }
    }

    fun indexOf(item: FeaturedCourseItem): Int = items.indexOf(item)

    fun itemAt(position: Int): FeaturedCourseItem? = items.getOrNull(position)

    inner class VH(val binding: ItemRailCardBinding) : RecyclerView.ViewHolder(binding.root) {
        init {
            binding.root.setOnClickListener {
                val pos = bindingAdapterPosition
                if (pos != RecyclerView.NO_POSITION) onClick(items[pos])
            }
            binding.root.setOnLongClickListener {
                val pos = bindingAdapterPosition
                if (pos == RecyclerView.NO_POSITION) return@setOnLongClickListener false
                Toast.makeText(binding.root.context, items[pos].name, Toast.LENGTH_LONG).show()
                true
            }
            // Mesmo foco das outras fileiras (gémeo do RailAdapter).
            val bigTvCard = tvCardWidthDp > 200f && TvUtils.isTv(binding.root.context)
            if (bigTvCard) {
                FocusAnimator.attachCard(
                    binding.cardRoot, true,
                    scaleTv = FocusAnimator.SCALE_TV_DENSE,
                    ringColorRes = R.color.tile_focus_ring_white,
                    ringWidthDp = 4f
                )
            } else {
                FocusAnimator.attachCard(binding.cardRoot, TvUtils.isTv(binding.root.context))
            }
            TapFeedback.attachPress(binding.cardRoot, TvUtils.isTv(binding.root.context))
            if (TvUtils.isTv(binding.root.context)) {
                val fit = TvAutoFit.forContext(binding.root.context)
                val cardWidthPx = fit.layoutPx(tvCardWidthDp)
                val rootLp = binding.cardRoot.layoutParams as ViewGroup.MarginLayoutParams
                rootLp.width = cardWidthPx
                rootLp.marginEnd = fit.gapHalfPx(tvCardWidthDp)
                binding.cardRoot.layoutParams = rootLp
                val imageArea = binding.cardThumbnail.parent as View
                imageArea.layoutParams = imageArea.layoutParams.apply {
                    height = cardWidthPx * 9 / 16
                }
                val big = tvCardWidthDp > 200f
                binding.cardTitle.setTextSize(TypedValue.COMPLEX_UNIT_SP, fit.textSp(if (big) 17f else 13f))
                binding.cardSubtitle.setTextSize(TypedValue.COMPLEX_UNIT_SP, fit.textSp(if (big) 13f else 10.5f))
                binding.cardDriveArt.setTextSize(TypedValue.COMPLEX_UNIT_SP, fit.textSp(if (big) 56f else 44f))
            }
            if (nextFocusUpId != View.NO_ID) itemView.nextFocusUpId = nextFocusUpId
            if (nextFocusDownId != View.NO_ID) itemView.nextFocusDownId = nextFocusDownId
        }
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): VH {
        val inflater = LayoutInflater.from(parent.context)
        return VH(ItemRailCardBinding.inflate(inflater, parent, false))
    }

    override fun onBindViewHolder(holder: VH, position: Int) {
        val item = items[position]
        if (nextFocusUpId != View.NO_ID) holder.itemView.nextFocusUpId = nextFocusUpId
        if (nextFocusDownId != View.NO_ID) holder.itemView.nextFocusDownId = nextFocusDownId
        val res = holder.itemView.resources
        val ctx = holder.itemView.context

        with(holder.binding) {
            cardTitle.setWordEllipsized(item.name)
            cardSubtitle.setWordEllipsized(item.driveName)
            cardSubtitle.visibility = View.VISIBLE

            if (itemColors.size != items.size) refreshItemColors()
            val fixedColor = itemColors[position]
            cardBg.background = CardGradient.drawable(res, fixedColor)
            if (plainTvBody && TvUtils.isTv(ctx)) {
                cardBody?.setBackgroundColor(android.graphics.Color.TRANSPARENT)
            } else {
                cardBody?.setBackgroundColor(fixedColor)
            }

            // Cadeia de capas (a mesma das outras fileiras): thumb
            // do 1.º vídeo → biblioteca por tipo → capa gerada do
            // drive → arte do drive (ícone). Nunca monograma.
            cardDriveArt.text = item.driveIcon
            val coverRes = DriveItem.coverResForPath(item.path)
            val showGeneratedOrDriveArt = {
                if (coverRes != null) {
                    cardThumbnail.visibility = View.VISIBLE
                    cardDriveArt.visibility = View.GONE
                    cardThumbnail.load(coverRes)
                } else {
                    cardThumbnail.visibility = View.GONE
                    cardDriveArt.visibility = View.VISIBLE
                }
            }
            val showDriveArt = {
                val libraryUrl = CoverLibrary.resolveStrict(
                    ctx, item.name, item.driveName, item.path
                )
                if (!libraryUrl.isNullOrBlank()) {
                    cardThumbnail.visibility = View.VISIBLE
                    cardDriveArt.visibility = View.GONE
                    cardThumbnail.load(libraryUrl) {
                        error(coverRes ?: R.drawable.card_gradient_pink)
                        listener(onError = { _, _ -> showGeneratedOrDriveArt() })
                    }
                } else {
                    showGeneratedOrDriveArt()
                }
            }
            val thumb = item.thumbUrl
            if (!thumb.isNullOrBlank()) {
                cardThumbnail.visibility = View.VISIBLE
                cardDriveArt.visibility = View.GONE
                cardThumbnail.load(thumb) {
                    error(coverRes ?: R.drawable.card_gradient_pink)
                    listener(onError = { _, _ -> showDriveArt() })
                }
                cardThumbnail.setOnClickListener(null)
            } else {
                showDriveArt()
            }

            // Pasta: sem progresso, sem selos, sem ⭐.
            progressRow.visibility = View.GONE
            cardProgress.visibility = View.GONE
            watchedBadge.visibility = View.GONE
            continueBadge.visibility = View.GONE
            favStar.visibility = View.GONE
        }

        val anim = AnimationUtils.loadAnimation(holder.itemView.context, R.anim.tile_appear)
        anim.startOffset = (position % 12) * 40L
        holder.binding.root.startAnimation(anim)
    }

    override fun getItemCount(): Int = items.size
}
