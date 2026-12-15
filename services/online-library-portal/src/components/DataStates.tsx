import { Button, Card, CardHeader, MessageBar, MessageBarBody, Skeleton, SkeletonItem, Text, Title3 } from '@fluentui/react-components';
import { ArrowClockwiseRegular, BoxRegular, WarningRegular } from '@fluentui/react-icons';

export function LoadingState({ label = 'Loading library information' }: { label?: string }) {
  return (
    <Card aria-label={label}>
      <CardHeader header={<Text weight="semibold">{label}</Text>} />
      <div className="skeleton-stack">
        <Skeleton><SkeletonItem size={24} /></Skeleton>
        <Skeleton><SkeletonItem size={24} /></Skeleton>
        <Skeleton><SkeletonItem size={24} /></Skeleton>
      </div>
    </Card>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Card className="state-card">
      <WarningRegular className="state-icon state-icon--warning" />
      <Title3>We couldn’t load this page</Title3>
      <MessageBar intent="error"><MessageBarBody>{message}</MessageBarBody></MessageBar>
      <Button icon={<ArrowClockwiseRegular />} appearance="primary" onClick={onRetry}>Try loading again</Button>
    </Card>
  );
}

export function EmptyState({ title, description, action, onAction }: { title: string; description: string; action: string; onAction: () => void }) {
  return (
    <Card className="state-card">
      <BoxRegular className="state-icon" />
      <Title3>{title}</Title3>
      <Text>{description}</Text>
      <Button appearance="primary" onClick={onAction}>{action}</Button>
    </Card>
  );
}
