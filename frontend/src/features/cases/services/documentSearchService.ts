
import api from "../../../lib/api";

import type {
  DocumentSearchResponse,
} from "../types/document-search.types";

export const documentSearchService = {
  async search(
    query: string,
    page: number = 1,
    pageSize: number = 10,
  ): Promise<DocumentSearchResponse> {
    const response = await api.get<DocumentSearchResponse>(
      "/documents/search",
      {
        params: {
          q: query,
          page,
          page_size: pageSize,
        },
      },
    );

    return response.data;
  },
};
