import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "../../lib/api-client";
import { newsApi, type NewsFeed } from "./api";

const FEED_KEY = ["news", "feed"];

export function useNewsFeed() {
  return useQuery({
    queryKey: FEED_KEY,
    queryFn: newsApi.getFeed,
    staleTime: 30_000,
    refetchInterval: 30_000,
  });
}

/** Optimiste : le cœur bascule au clic, avant la réponse serveur ; reverti si la requête échoue. */
export function useToggleAnnouncementLike() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (announcementId: string) => newsApi.toggleAnnouncementLike(announcementId),
    onMutate: async (announcementId: string) => {
      await queryClient.cancelQueries({ queryKey: FEED_KEY });
      const previousFeed = queryClient.getQueryData<NewsFeed>(FEED_KEY);
      queryClient.setQueryData<NewsFeed>(FEED_KEY, (feed) =>
        feed
          ? {
              ...feed,
              announcements: feed.announcements.map((item) =>
                item.id === announcementId
                  ? {
                      ...item,
                      likedByMe: !item.likedByMe,
                      likeCount: item.likeCount + (item.likedByMe ? -1 : 1),
                    }
                  : item,
              ),
            }
          : feed,
      );
      return { previousFeed };
    },
    onError: (_err, _announcementId, context) => {
      if (context?.previousFeed) {
        queryClient.setQueryData(FEED_KEY, context.previousFeed);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: FEED_KEY });
    },
  });
}

export function useAnnouncementComments(announcementId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["news", "announcement-comments", announcementId],
    queryFn: () => newsApi.listAnnouncementComments(announcementId),
    enabled,
    staleTime: 10_000,
  });
}

function bumpCommentCount(queryClient: ReturnType<typeof useQueryClient>, announcementId: string, delta: number) {
  queryClient.setQueryData<NewsFeed>(FEED_KEY, (feed) =>
    feed
      ? {
          ...feed,
          announcements: feed.announcements.map((item) =>
            item.id === announcementId ? { ...item, commentCount: Math.max(0, item.commentCount + delta) } : item,
          ),
        }
      : feed,
  );
}

export function useCreateAnnouncementComment(announcementId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (content: string) => newsApi.createAnnouncementComment(announcementId, content),
    onSuccess: (comment) => {
      queryClient.setQueryData(["news", "announcement-comments", announcementId], (comments: typeof comment[] | undefined) =>
        comments ? [...comments, comment] : [comment],
      );
      bumpCommentCount(queryClient, announcementId, 1);
    },
  });
}

export function useDeleteAnnouncementComment(announcementId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (commentId: string) => newsApi.deleteAnnouncementComment(announcementId, commentId),
    onSuccess: (_void, commentId) => {
      queryClient.setQueryData(["news", "announcement-comments", announcementId], (comments: { id: string }[] | undefined) =>
        comments?.filter((comment) => comment.id !== commentId),
      );
      bumpCommentCount(queryClient, announcementId, -1);
    },
  });
}

export function useAdminAnnouncements(page: number) {
  return useQuery({
    queryKey: ["news", "admin-announcements", page],
    queryFn: () => newsApi.listAnnouncements(page),
    staleTime: 10_000,
  });
}

export function useAdminAnnouncementComments(announcementId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["news", "admin-announcement-comments", announcementId],
    queryFn: () => newsApi.listAdminAnnouncementComments(announcementId),
    enabled,
    staleTime: 10_000,
  });
}

export function useDeleteAdminAnnouncementComment(announcementId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (commentId: string) => newsApi.deleteAdminAnnouncementComment(announcementId, commentId),
    onSuccess: (_void, commentId) => {
      queryClient.setQueryData(["news", "admin-announcement-comments", announcementId], (comments: { id: string }[] | undefined) =>
        comments?.filter((comment) => comment.id !== commentId),
      );
      void queryClient.invalidateQueries({ queryKey: ["news", "admin-announcements"] });
    },
  });
}

export function useAdminPdfLibrary(page: number) {
  return useQuery({
    queryKey: ["news", "admin-pdf-library", page],
    queryFn: () => newsApi.listPdfLibrary(page),
    staleTime: 10_000,
  });
}

function useInvalidateNews() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["news"] });
  };
}

export function useCreateAnnouncement() {
  const invalidate = useInvalidateNews();
  return useMutation({
    mutationFn: newsApi.createAnnouncement,
    onSuccess: () => invalidate(),
  });
}

export function useUpdateAnnouncement() {
  const invalidate = useInvalidateNews();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: { title?: string; message?: string } }) =>
      newsApi.updateAnnouncement(id, input),
    onSuccess: () => invalidate(),
  });
}

export function useDeleteAnnouncement() {
  const invalidate = useInvalidateNews();
  return useMutation({
    mutationFn: (id: string) => newsApi.deleteAnnouncement(id),
    onSuccess: () => invalidate(),
  });
}

export function useCreatePdfLibraryItem() {
  const invalidate = useInvalidateNews();
  return useMutation({
    mutationFn: newsApi.createPdfLibraryItem,
    onSuccess: () => invalidate(),
  });
}

export function useUpdatePdfLibraryItem() {
  const invalidate = useInvalidateNews();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: { title?: string; description?: string } }) =>
      newsApi.updatePdfLibraryItem(id, input),
    onSuccess: () => invalidate(),
  });
}

export function useDeletePdfLibraryItem() {
  const invalidate = useInvalidateNews();
  return useMutation({
    mutationFn: (id: string) => newsApi.deletePdfLibraryItem(id),
    onSuccess: () => invalidate(),
  });
}

export function describeNewsError(error: unknown): string {
  if (error instanceof ApiError) {
    const code = error.body.error.code;
    if (code === "UNSUPPORTED_FILE_TYPE") return "Unsupported file type.";
    if (code === "FILE_TOO_LARGE") return "This file is too large.";
    if (code === "FILE_REQUIRED") return "Choose a PDF file first.";
    if (code === "NOT_COMMENT_OWNER") return "You can only delete your own comments.";
    if (code === "COMMENT_NOT_FOUND") return "This comment no longer exists.";
    if (code === "ANNOUNCEMENT_NOT_FOUND") return "This announcement no longer exists.";
    return error.body.error.message;
  }
  return "An unexpected error occurred.";
}
