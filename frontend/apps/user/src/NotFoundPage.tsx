import { Button } from "@shared/components/ui/Button";
import { FullScreenMessage } from "@shared/components/ui/FullScreenMessage";
import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <FullScreenMessage title="This page does not exist">
      <Link to="/chat">
        <Button variant="primary" tabIndex={-1}>
          Go to chat
        </Button>
      </Link>
    </FullScreenMessage>
  );
}
