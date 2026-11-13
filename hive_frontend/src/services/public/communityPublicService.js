import axios from "axios";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
const COMMUNITY_POSTS_URL = `${API_BASE}/public_hive/community-posts/`;

const communityPublicService = {
  getCommunityPosts: async () => {
    if (!API_BASE) {
      throw new Error(
        "The backend URL is not configured. Please check VITE_API_BASE_URL."
      );
    }

    const response = await axios.get(COMMUNITY_POSTS_URL, {
      withCredentials: true,
    });

    return response.data;
  },
};

export default communityPublicService;