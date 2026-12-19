/**
 * The patient's feet and the photos of them.
 *
 * <p>There are two kinds of photos. An {@link journal.model.foot.OverviewImage} shows a whole foot and
 * belongs to a journal note; findings are marked on it. A {@link journal.model.foot.CloseUpImage} shows
 * one finding up close and belongs to its registration. Both store only the path of the file, while the
 * file itself is saved by {@link journal.function.FileStorage}.
 */
package journal.model.foot;
