// Adds horizontal drag/swipe to a deck while allowing normal vertical page scrolling.
export function attachSwipe(surface, visual, onStep) {
  let gesture;
  let suppressClick = false;
  let blockedTarget;
  let clearClickTimer;
  let wheelTotal = 0;
  let wheelTimer;
  let wheelCooldown = 0;
  let dragFrame = 0;
  let pendingDx = 0;
  const clamp = (value,min,max) => Math.min(max,Math.max(min,value));
  function paintDrag() {
    dragFrame = 0;
    visual.style.setProperty('--drag-x', `${clamp(pendingDx,-140,140)}px`);
    visual.style.setProperty('--drag-rotation', `${clamp(pendingDx/45,-3.2,3.2)}deg`);
  }

  function pointerDown(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (event.target.closest('button,input,select,textarea')) return;
    gesture = {id:event.pointerId,x:event.clientX,y:event.clientY,dx:0,lastX:event.clientX,lastTime:event.timeStamp,velocity:0,dragging:false,target:event.target.closest('a')};
  }
  function pointerMove(event) {
    if (!gesture || event.pointerId !== gesture.id) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (!gesture.dragging) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx) * 1.2) {
        gesture = undefined;
        return;
      }
      if (Math.abs(dx) <= 12 || Math.abs(dx) <= Math.abs(dy) * 1.2) return;
      gesture.dragging = true;
      surface.classList.add('is-dragging');
      if (surface.setPointerCapture) {
        try { surface.setPointerCapture(event.pointerId) } catch { /* Pointer may have ended. */ }
      }
    }
    const elapsed = Math.max(event.timeStamp - gesture.lastTime, 1);
    const instantVelocity = (event.clientX - gesture.lastX) / elapsed;
    gesture.velocity = gesture.velocity * .35 + instantVelocity * .65;
    gesture.lastX = event.clientX;
    gesture.lastTime = event.timeStamp;
    gesture.dx = dx;
    event.preventDefault();
    pendingDx = dx;
    if (!dragFrame) dragFrame = requestAnimationFrame(paintDrag);
  }
  function pointerEnd(event) {
    if (!gesture || event.pointerId !== gesture.id) return;
    const {dragging,dx,target,lastTime,velocity} = gesture;
    gesture = undefined;
    if (!dragging) return;
    surface.classList.remove('is-dragging');
    if (dragFrame) {cancelAnimationFrame(dragFrame);dragFrame = 0}
    visual.style.setProperty('--drag-x','0px');
    visual.style.setProperty('--drag-rotation','0deg');
    suppressClick = true;
    blockedTarget = target;
    clearTimeout(clearClickTimer);
    clearClickTimer = setTimeout(() => {suppressClick = false; blockedTarget = undefined},350);
    if (event.type === 'pointercancel') return;
    const freshVelocity = velocity * clamp(1 - (event.timeStamp - lastTime) / 150, 0, 1);
    const projected = dx + clamp(freshVelocity * 75, -95, 95);
    if (Math.abs(projected) < 45 || (Math.abs(dx) < 16 && Math.abs(freshVelocity) < .65)) return;
    onStep(projected < 0 ? 1 : -1);
  }
  function wheel(event) {
    if (Math.abs(event.deltaX) < 8 || Math.abs(event.deltaX) < Math.abs(event.deltaY) * 1.35) return;
    event.preventDefault();
    if (performance.now() < wheelCooldown) return;
    wheelTotal += event.deltaX;
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => {wheelTotal = 0},180);
    if (Math.abs(wheelTotal) >= 42) {
      onStep(wheelTotal > 0 ? 1 : -1);
      wheelTotal = 0;
      wheelCooldown = performance.now() + 320;
    }
  }
  function cancelClick(event) {
    if (!suppressClick) return;
    if (surface.contains(event.target) && (!blockedTarget || blockedTarget.contains(event.target))) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
    suppressClick = false;
    blockedTarget = undefined;
  }
  surface.addEventListener('pointerdown',pointerDown);
  surface.addEventListener('pointermove',pointerMove);
  surface.addEventListener('pointerup',pointerEnd);
  surface.addEventListener('pointercancel',pointerEnd);
  surface.addEventListener('click',cancelClick,true);
  surface.addEventListener('wheel',wheel,{passive:false});
  return () => {
    if (dragFrame) cancelAnimationFrame(dragFrame);
    clearTimeout(clearClickTimer);
    clearTimeout(wheelTimer);
    surface.removeEventListener('pointerdown',pointerDown);
    surface.removeEventListener('pointermove',pointerMove);
    surface.removeEventListener('pointerup',pointerEnd);
    surface.removeEventListener('pointercancel',pointerEnd);
    surface.removeEventListener('click',cancelClick,true);
    surface.removeEventListener('wheel',wheel);
  };
}
