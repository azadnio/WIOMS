export class BaseResponseDto<TData> {
  success!: boolean;
  message!: string;
  data!: TData;
}
