// hooks/useArbitration.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { arbitrationApi, ArbitrationResponse, ActionResponse } from "@/apinew/arbitrationApi";
import { ArbitrationBounty } from "@/types/bounty";
import { toast } from "react-hot-toast";
import { useEffect, useRef } from "react";
import { CancelableRequest } from "@/utils/request";

/**
 * 仲裁功能相关的 hook
 */
export function useArbitration() {
  const queryClient = useQueryClient();
  const requestRef = useRef<CancelableRequest<ArbitrationResponse> | null>(null);
  const rejectMutationRef = useRef<CancelableRequest<ActionResponse> | null>(null);
  const approveMutationRef = useRef<CancelableRequest<ActionResponse> | null>(null);

  // 组件卸载时取消所有进行中的请求
  useEffect(() => {
    return () => {
      const currentRequest = requestRef.current;
      const currentRejectMutation = rejectMutationRef.current;
      const currentApproveMutation = approveMutationRef.current;
      
      if (currentRequest) {
        console.log("仲裁请求已取消");
        currentRequest.cancel("组件已卸载");
        requestRef.current = null;
      }
      
      if (currentRejectMutation) {
        currentRejectMutation.cancel("组件已卸载");
        rejectMutationRef.current = null;
      }
      
      if (currentApproveMutation) {
        currentApproveMutation.cancel("组件已卸载");
        approveMutationRef.current = null;
      }
    };
  }, []);

  // 获取仲裁列表
  const useArbitrationBounties = () =>
    useQuery({
      queryKey: ["arbitration", "bounties"],
      queryFn: async () => {
        try {
          const request = arbitrationApi.getArbitrationBounties();
          requestRef.current = request;
          
          const response = await request.promise;
          requestRef.current = null;
          
          // 转换为前端需要的格式
          return response.data.map((item: {
            submission: {
              submissionId: number;
              torrentId?: number;
              refuseReason?: string;
            };
            bounty: {
              bountyTitle: string;
              bountyDescription: string;
              bountyStatus: string;
            };
            creatorName: string;
          }) => ({
            submissionId: item.submission.submissionId,
            torrentId: item.submission?.torrentId,
            name: item.bounty.bountyTitle,
            description: item.bounty.bountyDescription,
            status: item.bounty.bountyStatus,
            publisher: item.creatorName,
            reason: item.submission?.refuseReason,
          } as ArbitrationBounty));
        } catch (error) {
          requestRef.current = null;
          console.error("获取仲裁列表失败:", error);
          throw error;
        }
      },
      staleTime: 5 * 60 * 1000, // 5分钟缓存
      refetchOnWindowFocus: false,
    });

  // 驳回仲裁
  const rejectArbitrationMutation = useMutation({
    mutationFn: async (submissionId: number) => {
      const request = arbitrationApi.rejectArbitration(submissionId);
      rejectMutationRef.current = request;
      
      try {
        const response = await request.promise;
        rejectMutationRef.current = null;
        return response;
      } catch (error) {
        rejectMutationRef.current = null;
        throw error;
      }
    },
    onSuccess: () => {
      toast.success("已驳回仲裁请求");
      // 重新获取仲裁列表
      queryClient.invalidateQueries({ queryKey: ["arbitration", "bounties"] });
    },
    onError: (error) => {
      console.error("驳回仲裁失败:", error);
      toast.error(
        `操作失败: ${error instanceof Error ? error.message : "未知错误"}`
      );
    },
  });

  // 同意仲裁
  const approveArbitrationMutation = useMutation({
    mutationFn: async (submissionId: number) => {
      const request = arbitrationApi.approveArbitration(submissionId);
      approveMutationRef.current = request;
      
      try {
        const response = await request.promise;
        approveMutationRef.current = null;
        return response;
      } catch (error) {
        approveMutationRef.current = null;
        throw error;
      }
    },
    onSuccess: () => {
      toast.success("已同意仲裁请求");
      // 重新获取仲裁列表
      queryClient.invalidateQueries({ queryKey: ["arbitration", "bounties"] });
    },
    onError: (error) => {
      console.error("同意仲裁失败:", error);
      toast.error(
        `操作失败: ${error instanceof Error ? error.message : "未知错误"}`
      );
    },
  });

  // 手动取消请求的方法
  const cancelRequests = (reason = "用户取消") => {
    if (requestRef.current) {
      requestRef.current.cancel(reason);
      requestRef.current = null;
    }
    if (rejectMutationRef.current) {
      rejectMutationRef.current.cancel(reason);
      rejectMutationRef.current = null;
    }
    if (approveMutationRef.current) {
      approveMutationRef.current.cancel(reason);
      approveMutationRef.current = null;
    }
  };

  return {
    useArbitrationBounties,
    rejectArbitrationMutation,
    approveArbitrationMutation,
    cancelRequests, // 导出取消请求的方法
  };
}
