package fr.minerite.launcher.mixin;

import fr.minerite.launcher.PresenceClient;
import net.minecraft.ChatFormatting;
import net.minecraft.client.renderer.entity.EntityRenderer;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.player.Player;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(EntityRenderer.class)
abstract class EntityRendererMixin {
    @Inject(method = "getNameTag", at = @At("RETURN"), cancellable = true)
    private void minerite$addOverheadBadge(Entity entity, CallbackInfoReturnable<Component> cir) {
        if (!(entity instanceof Player) || !PresenceClient.usesMinerite(entity.getUUID())) return;
        String title = PresenceClient.title(entity.getUUID());
        var badge = Component.literal("◆ ").withStyle(ChatFormatting.AQUA);
        if (!title.isBlank()) badge.append(Component.literal("[" + title + "] ").withStyle(ChatFormatting.GOLD));
        badge.append(cir.getReturnValue());
        cir.setReturnValue(badge);
    }
}
