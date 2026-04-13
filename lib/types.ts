export type Photo = {
  id: string;
  url: string;
  takenAt: string;
};

export type LocationGroup = {
  id: string;
  name: string;
  photos: Photo[];
  selectedPhotoId: string;
  memo: string;
};

export type Trip = {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  locations: LocationGroup[];
};