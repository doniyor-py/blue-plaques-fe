import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PlaqueCard } from './plaque-card';
import { testProviders } from '../../testing/test-providers';

describe('PlaqueCard', () => {
  let fixture: ComponentFixture<PlaqueCard>;

  function render(plaque: any): HTMLElement {
    fixture = TestBed.createComponent(PlaqueCard);
    fixture.componentInstance.plaque = plaque;
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PlaqueCard],
      providers: testProviders
    }).compileComponents();
  });

  it('should show a photo, the details and the rating', () => {
    const card = render({
      _id: 'p1', title: 'Charles Dickens blue plaque', borough: 'Camden', category: 'literature',
      address: '48 Doughty Street, Camden, WC1', people: [{ name: 'Charles Dickens' }],
      photo_thumb: '/thumb.jpg', rating: 4.7, review_count: 1
    });
    expect(card.querySelector('img')?.getAttribute('src')).toBe('/thumb.jpg');
    expect(card.querySelector('.meta')?.textContent).toContain('Camden · Writers');
    expect(card.querySelector('a')?.getAttribute('href')).toBe('/plaques/p1');
    expect(card.querySelector('.street')?.textContent).toContain('48 Doughty Street');
    expect(card.querySelector('.rating')?.textContent).toContain('4.7');
    expect(card.querySelector('.rating')?.textContent).toContain('1 review');
  });

  it('should show the plaque\'s own roundel and "No reviews yet" without photos or ratings', () => {
    const card = render({ _id: 'p2', title: 'Sydney Smith brown plaque', colour: 'brown',
                          inscription: 'Sydney Smith 1771-1845 author and wit lived here',
                          people: [{ name: 'Sydney Smith', born: 1771, died: 1845 }],
                          photo_thumb: null, rating: null, review_count: 0 });
    expect(card.querySelector('img')).toBeNull();
    const tile = card.querySelector('.tile')!;
    expect(tile.getAttribute('aria-hidden')).toBe('true');
    expect(tile.querySelector('.roundel-name')?.textContent).toContain('Sydney Smith');
    expect(tile.querySelector('.roundel-years')).toBeNull();
    expect((tile.querySelector('.big-roundel') as HTMLElement).style.getPropertyValue('--disc')).toBe('var(--marker-brown)');
    expect(card.querySelector('.rating')?.textContent).toContain('No reviews yet');
  });

  it('should leave out the rating line when the list sends no card summary', () => {
    const card = render({ _id: 'p3', title: 'Stone plaque', people: [] });
    expect(card.querySelector('.rating')).toBeNull();
  });
});
