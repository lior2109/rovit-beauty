import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { X, Plus, Loader2 } from "lucide-react";

export default function AssignPostsToAutomation({ client, assignedPostIds, onUpdate }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const allPosts = await base44.entities.ContentPost.filter({ client_id: client.id }, "-created_date", 100);
        // Only show draft posts (not scheduled/published)
        setPosts(allPosts.filter(p => p.status === "draft"));
      } catch (e) {
        console.error("Failed to load posts:", e);
      }
      setLoading(false);
    };
    if (client?.id) load();
  }, [client?.id]);

  const unassignPost = (postId) => {
    onUpdate(assignedPostIds.filter(id => id !== postId));
  };

  const assignPost = (postId) => {
    if (!assignedPostIds.includes(postId)) {
      onUpdate([...assignedPostIds, postId]);
    }
    setShowModal(false);
  };

  const assignedPosts = posts.filter(p => assignedPostIds.includes(p.id));
  const availablePosts = posts.filter(p => !assignedPostIds.includes(p.id));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <label className="text-xs text-gray-400 mb-1 block">פוסטים קיימים בתוכנית</label>
          <p className="text-xs text-gray-600">בחר פוסטים קיימים שיהיו חלק מהתוכנית</p>
        </div>
        <button onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-700 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors">
          <Plus className="w-3 h-3" /> הוסף פוסט
        </button>
      </div>

      {/* Assigned posts */}
      {assignedPosts.length > 0 ? (
        <div className="space-y-2">
          {assignedPosts.map(post => (
            <div key={post.id} className="bg-gray-900 border border-violet-800/40 rounded-lg p-3 flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white font-medium truncate">{post.content_text?.slice(0, 60)}...</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`text-xs px-2 py-0.5 rounded-full capitalize 
                    ${post.platform === "instagram" ? "bg-pink-900/40 text-pink-400" :
                      post.platform === "facebook" ? "bg-blue-900/40 text-blue-400" :
                      "bg-sky-900/40 text-sky-400"}`}>
                    {post.platform === "twitter" ? "Twitter/X" : post.platform}
                  </span>
                  <span className="text-xs text-gray-500">טיוטה</span>
                </div>
              </div>
              <button onClick={() => unassignPost(post.id)}
                className="flex-shrink-0 text-gray-400 hover:text-red-400 transition-colors p-1">
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-6 bg-gray-900/50 border border-gray-800 rounded-lg">
          <p className="text-sm text-gray-500">אין פוסטים משויכים עדיין</p>
        </div>
      )}

      {/* Modal to select posts */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-[#141b2b] border border-white/5 rounded-xl w-full max-w-md max-h-96 overflow-y-auto">
            <div className="sticky top-0 bg-gray-900 border-b border-white/5 px-4 py-3 flex items-center justify-between">
              <h3 className="font-semibold text-white">בחר פוסט</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {loading ? (
              <div className="p-8 flex items-center justify-center">
                <Loader2 className="w-5 h-5 text-violet-400 animate-spin" />
              </div>
            ) : availablePosts.length === 0 ? (
              <div className="p-6 text-center text-gray-500 text-sm">
                אין פוסטים זמינים
              </div>
            ) : (
              <div className="p-3 space-y-2">
                {availablePosts.map(post => (
                  <button key={post.id} onClick={() => assignPost(post.id)}
                    className="w-full text-left bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg p-3 transition-colors">
                    <p className="text-sm text-white font-medium truncate">{post.content_text?.slice(0, 60)}...</p>
                    <span className={`text-xs inline-block mt-1 px-2 py-0.5 rounded-full capitalize
                      ${post.platform === "instagram" ? "bg-pink-900/40 text-pink-400" :
                        post.platform === "facebook" ? "bg-blue-900/40 text-blue-400" :
                        "bg-sky-900/40 text-sky-400"}`}>
                      {post.platform === "twitter" ? "Twitter/X" : post.platform}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}