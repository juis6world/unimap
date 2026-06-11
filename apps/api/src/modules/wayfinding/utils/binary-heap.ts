interface HeapEntry<T> {
  readonly priority: number;
  readonly value: T;
}

export class BinaryMinHeap<T> {
  private readonly data: Array<HeapEntry<T>> = [];

  get size(): number {
    return this.data.length;
  }

  push(value: T, priority: number): void {
    this.data.push({ value, priority });
    this.siftUp(this.data.length - 1);
  }

  pop(): T | undefined {
    if (this.data.length === 0) {
      return undefined;
    }
    const top = this.data[0];
    const last = this.data.pop();
    if (this.data.length > 0 && last !== undefined) {
      this.data[0] = last;
      this.siftDown(0);
    }
    return top.value;
  }

  private siftUp(index: number): void {
    let current = index;
    while (current > 0) {
      const parent = (current - 1) >>> 1;
      if (this.data[current].priority < this.data[parent].priority) {
        const tmp = this.data[current];
        this.data[current] = this.data[parent];
        this.data[parent] = tmp;
        current = parent;
      } else {
        break;
      }
    }
  }

  private siftDown(index: number): void {
    const n = this.data.length;
    let current = index;
    while (true) {
      const left = 2 * current + 1;
      const right = 2 * current + 2;
      let smallest = current;
      if (left < n && this.data[left].priority < this.data[smallest].priority) {
        smallest = left;
      }
      if (right < n && this.data[right].priority < this.data[smallest].priority) {
        smallest = right;
      }
      if (smallest === current) {
        return;
      }
      const tmp = this.data[current];
      this.data[current] = this.data[smallest];
      this.data[smallest] = tmp;
      current = smallest;
    }
  }
}
