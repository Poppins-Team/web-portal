import { ReviewItem } from '@/types';
import { IReviewRepository } from './contracts';
import { LocalStorageAdapter, STORAGE_KEYS } from './localStorageAdapter';
import { initialReviewsList } from '@/mocks/seeds';

export class ReviewRepository implements IReviewRepository {
  async list(): Promise<ReviewItem[]> {
    return LocalStorageAdapter.get<ReviewItem[]>(
      STORAGE_KEYS.REVIEWS,
      initialReviewsList
    );
  }
}

export const reviewRepository = new ReviewRepository();
