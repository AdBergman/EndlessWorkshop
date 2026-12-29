package ewshop.api;

import ewshop.domain.Approval;
import ewshop.domain.GameData;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class ApprovalController {
    private final Approval approval;

    ApprovalController(GameData game) {
        approval = game.approval();
    }

    /** What Approval is good for, and why it falls. */
    @GetMapping("/api/game/approval")
    Approval approval() {
        return approval;
    }
}
